import { db } from './database';
import { resetPlanning } from './planning';
import type { CustomerId } from './demo';

export const resetCustomer = db.transaction((owner: CustomerId) => {
  db.prepare('DELETE FROM category_edits WHERE customer_id=?').run(owner);
  resetPlanning(owner);
});
