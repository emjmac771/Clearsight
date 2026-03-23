import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  // Check if user already has properties (don't double-seed)
  const { data: existing } = await supabase
    .from("properties")
    .select("id")
    .eq("user_id", user.id)
    .limit(1);

  if (existing && existing.length > 0) {
    return NextResponse.json({ message: "Already seeded" });
  }

  // Seed 3 Eldon Road flats
  const { data: props } = await supabase
    .from("properties")
    .insert([
      {
        user_id: user.id,
        name: "14 Eldon Road, Flat A",
        address: "14 Eldon Road, Flat A, London N8 9SN",
        nickname: "Flat A",
        tenant_name: "James & Sarah Mitchell",
        agent_name: "Foxtons",
        monthly_rent_pence: 155000,
        mortgage_monthly_pence: 72800,
      },
      {
        user_id: user.id,
        name: "14 Eldon Road, Flat B",
        address: "14 Eldon Road, Flat B, London N8 9SN",
        nickname: "Flat B",
        tenant_name: "Dr Anika Patel",
        agent_name: "Foxtons",
        monthly_rent_pence: 145000,
        mortgage_monthly_pence: 68500,
      },
      {
        user_id: user.id,
        name: "14 Eldon Road, Flat C",
        address: "14 Eldon Road, Flat C, London N8 9SN",
        nickname: "Flat C",
        tenant_name: "Marcus Cole",
        agent_name: "Foxtons",
        monthly_rent_pence: 135000,
        mortgage_monthly_pence: 65200,
      },
    ])
    .select();

  // Seed estate settings
  await supabase.from("estate_settings").insert({
    user_id: user.id,
    estate_name: "Eldon Road Estate",
    tax_reserve_percent: 20,
    financial_year_start_month: 4,
  });

  // Seed assistant memories
  await supabase.from("agent_memories").insert([
    {
      user_id: user.id,
      key: "payment_habit",
      value: "When paying for maintenance or emergency repairs, mum usually pays from her personal card and needs reimbursement from the estate.",
    },
    {
      user_id: user.id,
      key: "communication_style",
      value: "Mum prefers simple, clear language. Avoid financial jargon. Explain what things mean when first mentioned.",
    },
  ]);

  return NextResponse.json({
    message: "Seeded successfully",
    properties: props?.length || 0,
  });
}
