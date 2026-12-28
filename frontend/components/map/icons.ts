import L from "leaflet";

const DROPLET =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>';

// The icon box is larger than the visible pin so markers stay easy to tap.
const HIT_SIZE = 40;

function pinIcon(modifier: string): L.DivIcon {
  return L.divIcon({
    className: "refillmap-marker",
    html: `<div class="refillmap-marker-pin ${modifier}">${DROPLET}</div>`,
    iconSize: [HIT_SIZE, HIT_SIZE],
    iconAnchor: [HIT_SIZE / 2, HIT_SIZE / 2],
    popupAnchor: [0, -14],
  });
}

export const STATION_ICON = pinIcon("");
export const SELECTED_STATION_ICON = pinIcon("is-selected");
export const PICKER_ICON = pinIcon("is-picker");

export const USER_ICON = L.divIcon({
  className: "",
  html: '<div class="refillmap-user-dot"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});
