import {z} from 'zod';
const amount=z.number().finite().nonnegative();
export const snapshot=z.object({id:z.string().min(1),at:z.string().min(1),lines:z.array(z.object({name:z.string(),sku:z.string().nullable(),qty:amount,price:amount})).nonempty(),subtotal:amount,discount:amount,total:amount,method:z.enum(['cash','qrish']),received:amount,customer_name:z.string().nullish(),store:z.object({name:z.string(),address:z.string().nullable(),paper_mm:z.union([z.literal(58),z.literal(80)]),logo_path:z.string().nullable(),social_media:z.string().nullish()})});
export type ReceiptData=z.infer<typeof snapshot>;
export const money=(n:number)=>'Rp '+n.toLocaleString('id-ID');
