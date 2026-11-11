export default function BackendHomePage() {
  return (
    <main style={{ maxWidth: 800, margin: "0 auto", lineHeight: 1.6 }}>
      <h1 style={{ color: "#38bdf8" }}>🚀 ROVIA Backend API</h1>
      <p>Le backend Next.js fonctionne avec succès avec SQLite.</p>

      <section style={{ background: "#1e293b", padding: "1.5rem", borderRadius: 8, marginTop: "1.5rem" }}>
        <h2 style={{ color: "#f1f5f9", marginTop: 0 }}>Endpoints disponibles :</h2>
        <ul>
          <li>
            <code>GET /api/health</code> : Vérification du statut de l&apos;API et de la base de données SQLite.
          </li>
          <li>
            <code>GET /api/users</code> : Liste des utilisateurs.
          </li>
          <li>
            <code>POST /api/users</code> : Création d&apos;un utilisateur (JSON body: <code>&#123; &quot;email&quot;, &quot;name&quot; &#125;</code>).
          </li>
        </ul>
      </section>

      <section style={{ background: "#1e293b", padding: "1.5rem", borderRadius: 8, marginTop: "1.5rem" }}>
        <h2 style={{ color: "#f1f5f9", marginTop: 0 }}>Commandes utiles :</h2>
        <pre style={{ background: "#020617", padding: "1rem", borderRadius: 6, overflowX: "auto" }}>
          <code>
            {`# Générer le client Prisma
npx prisma generate

# Appliquer les migrations SQLite
npx prisma migrate dev --name init

# Ouvrir l'explorateur de données Prisma Studio
npx prisma studio`}
          </code>
        </pre>
      </section>
    </main>
  );
}
