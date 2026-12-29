REVOKE DELETE, TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.crm_lead_qualification
FROM service_role RESTRICT;
