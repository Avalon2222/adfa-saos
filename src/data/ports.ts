import type { Text } from "../lib/types.ts";

export type Port = {
  id: string;
  name: string;
  country: Text;
  /** Perkiraan lama pelayaran dari Tanjung Priok, dalam hari. */
  days: number;
  /** Jarak laut kira-kira, dalam kilometer. */
  km: number;
  /** Posisi di peta rute: bujur dan lintang. */
  at: [number, number];
  main?: boolean;
};

export const origin = { name: "Tanjung Priok", city: "Jakarta", at: [106.88, -6.1] as [number, number] };

export const ports: Port[] = [
  { id: "jeddah", name: "Jeddah Islamic Port", country: { id: "Arab Saudi", en: "Saudi Arabia" }, days: 21, km: 8500, at: [39.17, 21.48], main: true },
  { id: "dammam", name: "King Abdulaziz Port, Dammam", country: { id: "Arab Saudi", en: "Saudi Arabia" }, days: 24, km: 7900, at: [50.2, 26.5] },
  { id: "jebel-ali", name: "Jebel Ali, Dubai", country: { id: "Uni Emirat Arab", en: "United Arab Emirates" }, days: 16, km: 7200, at: [55.03, 25.01] },
  { id: "hamad", name: "Hamad Port, Doha", country: { id: "Qatar", en: "Qatar" }, days: 20, km: 7600, at: [51.6, 25.0] },
  { id: "shuwaikh", name: "Shuwaikh Port", country: { id: "Kuwait", en: "Kuwait" }, days: 25, km: 8300, at: [47.93, 29.35] },
  { id: "sohar", name: "Sohar Port", country: { id: "Oman", en: "Oman" }, days: 15, km: 6700, at: [56.63, 24.5] },
  { id: "khalifa", name: "Khalifa Bin Salman Port", country: { id: "Bahrain", en: "Bahrain" }, days: 23, km: 7800, at: [50.71, 26.2] },
];

export const portById = (id: string): Port => ports.find((port) => port.id === id) ?? ports[0]!;
