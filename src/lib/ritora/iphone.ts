export interface IphoneLink {
  linked: boolean;
  device_id: string | null;
  device_name: string | null;
  paired_at: string | null;
}

export interface IphonePairingCode {
  code: string;
  expires_at: string;
}

export function iphoneLink(row: { device_id: string | null; device_name: string | null; paired_at: string | null } | null): IphoneLink {
  const linked = Boolean(row?.device_id && row.device_name && row.paired_at);
  return {
    linked,
    device_id: linked ? row!.device_id : null,
    device_name: linked ? row!.device_name : null,
    paired_at: linked ? row!.paired_at : null,
  };
}