import { DEFAULT_ICON, DEFAULT_SECTIONS, SECTION_LABELS, SECTIONS } from "./const";
import type { CardConfig, HomeAssistant } from "./types";

// Drawn by Home Assistant's own form, so the card ships no editor element
export const configForm = () => ({
  schema: [
    { name: "device_id", required: true, selector: { device: { integration: "hgsmart" } } },
    { name: "title", selector: { text: {} } },
    { name: "icon", selector: { icon: { placeholder: DEFAULT_ICON } } },
    {
      name: "sections",
      selector: {
        select: {
          multiple: true,
          reorder: true,
          options: SECTIONS.map((s) => ({ value: s, label: SECTION_LABELS[s] })),
        },
      },
    },
    { name: "confirm_feed", selector: { boolean: {} } },
    {
      type: "expandable",
      name: "bowls",
      title: "Bowl names (two-bowl feeders)",
      schema: [
        { name: "left", selector: { text: {} } },
        { name: "right", selector: { text: {} } },
      ],
    },
  ],
  computeLabel: (s: { name: string }) =>
    ({
      device_id: "Feeder",
      title: "Title",
      icon: "Icon",
      sections: "Sections",
      confirm_feed: "Tap Feed twice to feed",
      left: "Left bowl",
      right: "Right bowl",
    })[s.name],
  computeHelper: (s: { name: string }) =>
    s.name === "sections" ? "Shown in this order, drag to rearrange. Left empty, the card shows the default ones" : undefined,
});

export const stubConfig = (hass: HomeAssistant): CardConfig => {
  const entity = Object.values(hass.entities).find((e) => e.platform === "hgsmart" && e.device_id);
  return { device_id: entity?.device_id ?? "", sections: [...DEFAULT_SECTIONS] };
};
