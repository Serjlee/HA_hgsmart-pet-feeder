import type { Section } from "./const";

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  language: string;
  config: { time_zone: string };
  entities: Record<string, { entity_id: string; device_id?: string; platform?: string }>;
  devices: Record<string, { name: string | null; name_by_user: string | null }>;
  callService(domain: string, service: string, data: Record<string, unknown>): Promise<unknown>;
  callWS<T>(msg: Record<string, unknown>): Promise<T>;
  formatEntityState(stateObj: HassEntity): string;
}

export interface CardConfig {
  device_id: string;
  title?: string;
  icon?: string;
  sections?: Section[];
  confirm_feed?: boolean;
  bowls?: { left?: string; right?: string };
}
