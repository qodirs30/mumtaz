export type Attempt = {key:string; sale:Record<string,unknown>};
export function attemptSlot(user:string,workspace:string) { return `pos-pay-v2:${workspace}:${user}`; }
export function remember(storage:Pick<Storage,'getItem'|'setItem'>,slot:string,sale:Attempt['sale']):Attempt {
  const saved=storage.getItem(slot);
  if(saved!==null) {
    const prior=JSON.parse(saved) as Attempt;
    if(!prior.key || JSON.stringify(prior.sale)!==JSON.stringify(sale)) throw Error('Selesaikan pembayaran tertunda terlebih dahulu.');
    return prior;
  }
  const attempt={key:crypto.randomUUID(),sale};
  storage.setItem(slot,JSON.stringify(attempt));
  return attempt;
}
