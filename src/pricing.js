// A group price is the exact total for a specified traveller count.
// Unlisted counts use the separately entered fallback per-person rate, if any.
export const roundMoney=n=>Math.round((n+Number.EPSILON)*100)/100;
export function groupQuote(p,count){
 if(!Number.isInteger(count)||count<(p.min_travellers??1)||count>(p.max_travellers??500))return {rate:null,total:null,source:'invalid'};
 const tier=(p.group_prices||[]).find(x=>x.members===count);
 if(tier)return {rate:roundMoney(tier.total/count),total:tier.total,source:'group'};
 return p.price==null?{rate:null,total:null,source:'request'}:{rate:p.price,total:p.price*count,source:'per_person'};
}
export function startingRate(p){
 const rates=(p.group_prices||[]).filter(x=>x.members>=(p.min_travellers??1)&&x.members<=(p.max_travellers??500)).map(x=>roundMoney(x.total/x.members));
 if(p.price!=null&&new Set((p.group_prices||[]).map(x=>x.members)).size<(p.max_travellers??500)-(p.min_travellers??1)+1)rates.push(p.price);
 return rates.length?Math.min(...rates):null;
}
export const moneyText=n=>n==null?'Quote on request':'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2});
