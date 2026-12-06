// The backend this copy of Leyra talks to. Production and Dev differ only here.
// Dev with its own Supabase project: set url + publishableKey to that project and
// ownBackend to true. Never put the service-role key in this file: it is public.
export const backend = {
  url: 'https://rtofktdkjdblvwozdwil.supabase.co',
  publishableKey: 'sb_publishable_pL8gRoB-DmRjBh4dZOBFDg_mZKKVvay',
  // false: this preview reads the production backend and every write is blocked.
  ownBackend: false,
  // Fictional showcases, the Vodyanitsa leaderboard and other preview-only examples.
  demoData: true,
};

export const functionUrl = name => `${backend.url}/functions/v1/${name}`;
