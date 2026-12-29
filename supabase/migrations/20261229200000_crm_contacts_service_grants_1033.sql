REVOKE TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.crm_contacts, public.crm_contact_points
FROM service_role RESTRICT;
