// Adresse publique de la base et sa clé publique (protégée par les règles de la base).
export default function handler(req, res) {
  const supabaseUrl = process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';
  res.setHeader('cache-control', 'public, max-age=300');
  if (!supabaseUrl || !supabaseAnonKey) return res.status(503).json({ error: 'Site pas encore configuré' });
  return res.status(200).json({ supabaseUrl, supabaseAnonKey });
}
