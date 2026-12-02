INSERT INTO users(id,created_at) VALUES('qa-user','2026-01-01T00:00:00.000Z');
INSERT INTO credit_principals(id,type,user_id,created_at)
VALUES('qa-owner','account','qa-user','2026-01-01T00:00:00.000Z');
INSERT INTO credit_wallets(principal_id,created_at,updated_at)
VALUES('qa-owner','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
INSERT INTO credit_ledger(id,wallet_id,sequence,operation,kind,idempotency_key,requested_amount,applied_amount,resulting_balance,created_at)
VALUES('qa-entry','qa-owner',1,'credit','visit','qa-visit',5,5,5,'2026-01-01T00:00:00.000Z');
