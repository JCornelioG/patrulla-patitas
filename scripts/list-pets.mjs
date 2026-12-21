// Herramienta de mantenimiento: lista las mascotas visibles en Firestore de
// producción vía auth anónima. Desde las reglas de la Fase 13 solo devuelve
// las alertas activas (status 'lost'): las mascotas "en casa" ya no son
// públicas. Para ver todo, usa la consola de Firebase.
//   node scripts/list-pets.mjs
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';
import { firebaseConfig } from '../src/config/firebase.js';

const app = initializeApp(firebaseConfig);
await signInAnonymously(getAuth(app));
const db = getFirestore(app);
const snap = await getDocs(query(collection(db, 'pets'), where('status', '==', 'lost')));

console.log(`Total: ${snap.size} mascota(s)\n`);
snap.forEach((d) => {
  const p = d.data();
  console.log(
    `${d.id}\t| ${p.name ?? '(sin nombre)'}\t| ${p.status}\t| owner=${p.ownerId?.slice(0, 8)}\t| created=${p.createdAt ? new Date(p.createdAt).toISOString().slice(0, 10) : '?'}`,
  );
});
process.exit(0);
