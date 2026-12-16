-- Export review requests first. Queued events remain in the billing ledger for reconciliation.
begin;
drop function if exists public.request_stripe_affiliate_review(text,text);
drop table if exists public.stripe_affiliate_review_requests;
commit;
