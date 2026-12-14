// =========================================================
// LANTAD — Supabase PostgreSQL & Auth Client Wrapper
// =========================================================

const SUPABASE_CONFIG = {
  url: "https://jdxivfqlopbxdgfizgrq.supabase.co",
  publishableKey: "sb_publishable_LWpmLrDGs64Kh_lvXQp_DA_CdTXvRTG",
};

(function () {
  let _client = null;

  function isConfigured() {
    return Boolean(
      SUPABASE_CONFIG.url &&
        SUPABASE_CONFIG.url.startsWith("https://") &&
        SUPABASE_CONFIG.publishableKey &&
        !SUPABASE_CONFIG.publishableKey.includes("PASTE_YOUR")
    );
  }

  function getClient() {
    if (!isConfigured() || !window.supabase || !window.supabase.createClient) {
      return null;
    }
    if (!_client) {
      _client = window.supabase.createClient(
        SUPABASE_CONFIG.url,
        SUPABASE_CONFIG.publishableKey
      );
    }
    return _client;
  }

  function mapProjectFromDb(row) {
    const rate = Number(row.market_rate ?? row.marketRate ?? 0);
    return {
      id: row.id,
      title: row.title,
      city: row.city,
      barangay: row.barangay,
      lat: Number(row.lat),
      lng: Number(row.lng),
      area: Number(row.area),
      marketRate: rate,
      market_rate: rate,
      declared: Number(row.declared),
      image: row.image || "",
      sources: Array.isArray(row.sources) ? row.sources : [],
    };
  }

  function mapProjectToDb(project) {
    return {
      id: project.id,
      title: project.title,
      city: project.city,
      barangay: project.barangay,
      lat: Number(project.lat),
      lng: Number(project.lng),
      area: Number(project.area),
      market_rate: Number(project.marketRate ?? project.market_rate ?? 0),
      declared: Number(project.declared),
      image: project.image || "",
      sources: Array.isArray(project.sources) ? project.sources : [],
      updated_at: new Date().toISOString(),
    };
  }

  function mapMemberFromDb(row) {
    const order = Number(row.sort_order ?? row.sortOrder ?? 0);
    return {
      key: row.key,
      name: row.name,
      role: row.role,
      badge: row.badge || "CORE TEAM",
      initials: row.initials,
      photo: row.photo || "",
      summary: row.summary || "",
      contributions: Array.isArray(row.contributions) ? row.contributions : [],
      sortOrder: order,
      sort_order: order,
    };
  }

  function mapMemberToDb(member) {
    return {
      key: member.key,
      name: member.name,
      role: member.role,
      badge: member.badge || "CORE TEAM",
      initials: member.initials,
      photo: member.photo || "",
      summary: member.summary || "",
      contributions: Array.isArray(member.contributions)
        ? member.contributions
        : [],
      sort_order: Number(member.sortOrder ?? member.sort_order ?? 0),
      updated_at: new Date().toISOString(),
    };
  }

  window.LantadDB = {
    config: SUPABASE_CONFIG,
    isConfigured,
    getClient,

    async signIn(email, password) {
      const client = getClient();
      if (!client) throw new Error("Supabase client is not configured.");
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return data;
    },

    async signOut() {
      const client = getClient();
      if (!client) return;
      const { error } = await client.auth.signOut();
      if (error) throw error;
    },

    async getSession() {
      const client = getClient();
      if (!client) return null;
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      return data.session;
    },

    onAuthStateChange(callback) {
      const client = getClient();
      if (!client) return null;
      return client.auth.onAuthStateChange(callback);
    },

    async fetchProjects() {
      const client = getClient();
      if (!client) throw new Error("Supabase client is not configured.");
      const { data, error } = await client
        .from("land_projects")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []).map(mapProjectFromDb);
    },

    async upsertProject(project) {
      const client = getClient();
      if (!client) throw new Error("Supabase client is not configured.");
      const payload = mapProjectToDb(project);
      const { data, error } = await client
        .from("land_projects")
        .upsert(payload, { onConflict: "id" })
        .select()
        .single();
      if (error) throw error;
      return mapProjectFromDb(data);
    },

    async deleteProject(id) {
      const client = getClient();
      if (!client) throw new Error("Supabase client is not configured.");
      const { error } = await client
        .from("land_projects")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },

    async fetchTeamMembers() {
      const client = getClient();
      if (!client) throw new Error("Supabase client is not configured.");
      const { data, error } = await client
        .from("team_members")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data || []).map(mapMemberFromDb);
    },

    async upsertTeamMember(member) {
      const client = getClient();
      if (!client) throw new Error("Supabase client is not configured.");
      const payload = mapMemberToDb(member);
      const { data, error } = await client
        .from("team_members")
        .upsert(payload, { onConflict: "key" })
        .select()
        .single();
      if (error) throw error;
      return mapMemberFromDb(data);
    },
  };
})();
