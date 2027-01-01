const supportEmail = "contact@okado.app";
const addressPattern = /^[a-z0-9.!#$%&'*+/=?^_{|}~\x60-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

function address(value: string) {
  const match = /^(?:[^<>\r\n]+<([^<>\r\n]+)>|([^<>\r\n]+))$/.exec(value.trim());
  const bare = (match?.[1] ?? match?.[2])?.trim();
  return bare && addressPattern.test(bare) ? bare : null;
}

function displayName(value: string) {
  const name = value.replace(/[\x00-\x1f\x7f<>"\\]/gu, " ").replace(/\s+/g, " ").trim();
  return /[,;:@()[\].]/.test(name) ? '"' + name + '"' : name;
}

export function transactionalSender(input: {
  configuredFrom: string;
  harmonized: boolean;
  merchantName?: string | null;
  customName?: string | null;
  customReplyTo?: string;
}) {
  const senderEmail = input.harmonized ? supportEmail : address(input.configuredFrom);
  if (!senderEmail) return null;
  const name = displayName(input.customName || "") || displayName(input.merchantName || "") || "Okado";
  const customReply = input.customReplyTo?.trim() || "";
  const replyTo = (addressPattern.test(customReply) ? customReply : undefined) ?? (input.harmonized ? supportEmail : undefined);
  return { from: name + " <" + senderEmail + ">", senderEmail, replyTo };
}
