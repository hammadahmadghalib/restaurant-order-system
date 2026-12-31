import { NextResponse } from "next/server";
import { getOrders } from "@/lib/store";
import { currentUser } from "@/lib/auth";
export async function GET() {
  if (!(await currentUser())) return NextResponse.json({ error: "Login required" }, { status: 401 });
  const orders = getOrders();
  const today = new Date(); today.setHours(0,0,0,0);
  const todays = orders.filter(o => o.createdAt >= today.getTime());
  const dishCount = new Map<string, number>();
  for (const o of orders) for (const i of o.items) dishCount.set(i.name, (dishCount.get(i.name)||0)+i.qty);
  const topDishes = [...dishCount.entries()].map(([name,count])=>({name,count}))
    .sort((a,b)=>b.count-a.count).slice(0,5);
  const days = Array.from({length:7},(_,k)=>{
    const d = new Date(today.getTime()-(6-k)*86400000);
    const next = d.getTime()+86400000;
    const dayOrders = orders.filter(o=>o.createdAt>=d.getTime()&&o.createdAt<next);
    return { label: d.toLocaleDateString("en-GB",{weekday:"short"}),
      sale: dayOrders.reduce((s,o)=>s+o.total,0), count: dayOrders.length };
  });
  return NextResponse.json({
    todaySale: todays.reduce((s,o)=>s+o.total,0), todayOrders: todays.length,
    totalOrders: orders.length, topDishes, days,
    activeOrders: orders.filter(o=>o.status!=="served").length,
  });
}
