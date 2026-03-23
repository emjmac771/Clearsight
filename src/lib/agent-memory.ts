/**
 * Agent memory — lets the assistant learn and remember preferences.
 * Stored in Supabase, scoped per user via RLS.
 */

export interface MemoryEntry {
  id: string;
  key: string;
  value: string;
  created_at: string;
}

async function getServerClient() {
  const { createClient } = await import("@/lib/supabase/server");
  return createClient();
}

async function getUserId(): Promise<string> {
  const supabase = await getServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user.id;
}

export async function getMemories(): Promise<MemoryEntry[]> {
  const supabase = await getServerClient();
  const { data } = await supabase
    .from("agent_memories")
    .select("*")
    .order("created_at", { ascending: true });
  return data || [];
}

export async function addMemory(key: string, value: string): Promise<MemoryEntry> {
  const supabase = await getServerClient();
  const userId = await getUserId();
  // Upsert by user_id + key
  const { data, error } = await supabase
    .from("agent_memories")
    .upsert({ user_id: userId, key, value }, { onConflict: "user_id,key" })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteMemory(id: string): Promise<void> {
  const supabase = await getServerClient();
  await supabase.from("agent_memories").delete().eq("id", id);
}

export function formatMemoriesForPrompt(mems: MemoryEntry[]): string {
  const userMems = mems.filter(
    (m) => m.key !== "assistant_name" && m.key !== "assistant_tone"
  );
  if (userMems.length === 0) return "No preferences learned yet.";
  return userMems.map((m) => `- ${m.value}`).join("\n");
}

export function getAssistantPersona(mems: MemoryEntry[]): {
  name: string;
  tone: string;
} {
  const nameEntry = mems.find((m) => m.key === "assistant_name");
  const toneEntry = mems.find((m) => m.key === "assistant_tone");
  return {
    name: nameEntry?.value || "Clearsight",
    tone: toneEntry?.value || "warm and professional",
  };
}
