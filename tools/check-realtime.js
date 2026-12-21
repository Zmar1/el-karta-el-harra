#!/usr/bin/env node
/**
 * Vérifie que Supabase Realtime est prêt pour le multijoueur en ligne (js/modes/online.js).
 *
 *   npm run check:realtime
 *
 *  1. Canal public de test : Broadcast + Presence fonctionnent-ils sur le projet ?
 *  2. Canal PRIVÉ « room:… » sans être connecté : le serveur doit REFUSER (règles RLS en place).
 *     - refus « Unauthorized / permission »  → ✅ prêt (les joueurs connectés passeront) ;
 *     - « MissingPartition »                  → Realtime Authorization pas encore initialisé (voir conseils) ;
 *     - accepté                                → ⚠️ canaux privés ouverts à tous : exécuter supabase/maj/48-….sql.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const cfg = fs.readFileSync(path.join(__dirname, '..', 'js', 'config.js'), 'utf8');
const url = (cfg.match(/supabaseUrl:\s*'([^']*)'/) || [])[1];
const key = (cfg.match(/supabasePublishableKey:\s*'([^']*)'/) || [])[1];
if (!url || !key) {
  console.error('❌ js/config.js : supabaseUrl ou supabasePublishableKey manquant.');
  process.exit(1);
}

const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function testPublic() {
  return new Promise((resolve) => {
    const ch = client.channel(`check-public-${Date.now()}`, { config: { broadcast: { self: true }, presence: { key: 'check' } } });
    let presence = false;
    const finish = async (ok, msg) => {
      await client.removeChannel(ch);
      resolve({ ok, msg });
    };
    const timer = setTimeout(() => finish(false, 'pas de réponse en 10 s'), 10000);
    ch.on('presence', { event: 'sync' }, () => { if (Object.keys(ch.presenceState()).length) presence = true; });
    ch.on('broadcast', { event: 'ping' }, () => {
      clearTimeout(timer);
      finish(true, presence ? 'Broadcast + Presence OK' : 'Broadcast OK (Presence pas encore vue)');
    });
    ch.subscribe(async (status, err) => {
      if (status === 'SUBSCRIBED') {
        await ch.track({ t: 1 });
        await wait(600);
        ch.send({ type: 'broadcast', event: 'ping', payload: {} });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timer);
        finish(false, `${status} ${err ? err.message : ''}`);
      }
    });
  });
}

function testPrivate() {
  return new Promise((resolve) => {
    const ch = client.channel('room:CHECK', { config: { private: true } });
    const finish = async (r) => {
      await client.removeChannel(ch);
      resolve(r);
    };
    const timer = setTimeout(() => finish({ state: 'timeout' }), 10000);
    ch.subscribe((status, err) => {
      if (status === 'SUBSCRIBED') {
        clearTimeout(timer);
        finish({ state: 'open' });
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timer);
        finish({ state: 'refused', reason: err ? err.message : status });
      }
    });
  });
}

(async () => {
  console.log(`🌐 Supabase Realtime : ${url}\n`);
  const pub = await testPublic();
  if (!pub.ok && /unauthori|private|public/i.test(pub.msg)) {
    console.log('ℹ️  Canal public refusé : « Allow public access » est désactivé (recommandé). Test public ignoré.');
  } else {
    console.log(`${pub.ok ? '✅' : '❌'} Canal public : ${pub.msg}`);
    if (!pub.ok) {
      console.log('   → Realtime semble désactivé ou injoignable (Project Settings → Realtime).');
      process.exit(1);
    }
  }

  const priv = await testPrivate();
  const reason = priv.reason || '';
  if (priv.state === 'refused' && /MissingPartition/i.test(reason)) {
    console.log('❌ Canal privé : « MissingPartition » → l\'autorisation Realtime n\'est pas encore initialisée.');
    console.log('   1. SQL Editor : exécuter supabase/maj/48-multijoueur-en-ligne.sql');
    console.log('   2. Project Settings → Realtime : décocher « Allow public access » puis « Save changes »');
    console.log('   3. Relancer « npm run check:realtime » (si ça persiste : redémarrer le projet, Settings → General → Restart).');
    process.exit(1);
  }
  if (priv.state === 'refused') {
    console.log(`✅ Canal privé : refusé sans compte, comme prévu (${reason}).`);
    console.log('   → Les joueurs connectés passeront si supabase/maj/48-multijoueur-en-ligne.sql a été exécuté');
    console.log('     (vérifier : select policyname from pg_policies where schemaname = \'realtime\';).');
    process.exit(0);
  }
  if (priv.state === 'open') {
    console.log('⚠️  Canal privé accepté SANS compte : les règles de supabase/maj/48-multijoueur-en-ligne.sql manquent.');
    process.exit(1);
  }
  console.log('❌ Canal privé : pas de réponse en 10 s.');
  process.exit(1);
})();



