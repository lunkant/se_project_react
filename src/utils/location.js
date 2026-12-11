// src/utils/location.js  (se_project_react)

import { defaultCoordinates } from "./constants";
import { handleServerResponse } from "./api";

const STORAGE_KEY = "wtwr-location"; // name of the saved entry in localStorage
const MAX_AGE_MS = 6 * 60 * 60 * 1000; // 6 hours, in milliseconds

// Asks the browser for the device's location.
// The first time this runs, the browser shows an "Allow location?" prompt.
// Returns a Promise that resolves to { latitude, longitude }.
export const getBrowserLocation = () =>
  new Promise((resolve, reject) => {
    // Some very old browsers have no geolocation support.
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      // Runs if the user clicks "Allow"
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      // Runs if the user clicks "Block", or it takes too long
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: false, // city-level is enough for weather, and faster
        timeout: 10000, // give up after 10 seconds (milliseconds)
        maximumAge: 600000, // reuse a location from the last 10 minutes
      },
    );
  });

// Estimates the visitor's location from their IP address.
// No permission prompt; accuracy is roughly the city, not the street.
export const getIpLocation = () =>
  fetch("https://ipwho.is/")
    .then(handleServerResponse) // checks the HTTP status, then parses the JSON
    .then((data) => {
      // This service reports its own problems in a "success" field.
      if (!data.success) {
        throw new Error("Failed to get IP-based location.");
      }
      return {
        latitude: data.latitude,
        longitude: data.longitude,
      };
    });

// Returns a saved location if it's recent enough, otherwise null.
const getSavedLocation = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY); // saved text, or null
    if (!saved) return null;

    const { latitude, longitude, savedAt } = JSON.parse(saved); // text -> object

    if (Date.now() - savedAt > MAX_AGE_MS) return null; // too old, ignore it

    return { latitude, longitude };
  } catch {
    // Corrupted data or storage blocked: act as if nothing was saved.
    return null;
  }
};

// Saves a location, rounded to about 1 km, with the time it was saved.
const saveLocation = ({ latitude, longitude }) => {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        latitude: Number(latitude.toFixed(2)), // 2 decimals = about 1 km
        longitude: Number(longitude.toFixed(2)),
        savedAt: Date.now(), // current time in milliseconds
      }),
    );
  } catch {
    // Storage blocked (some private-browsing modes): skip saving.
  }
};

// Tries a saved location, then the browser, then the IP estimate,
// then the default coordinates. Always returns a Promise.
export const getUserLocation = () => {
  const saved = getSavedLocation();
  if (saved) {
    // Promise.resolve turns a plain value into a Promise,
    // so App.jsx can always use .then() on the result.
    return Promise.resolve(saved);
  }

  return getBrowserLocation()
    .catch(() => getIpLocation()) // browser blocked or failed: try the IP estimate
    .then((location) => {
      saveLocation(location); // only a real location reaches this step
      return location;
    })
    .catch(() => defaultCoordinates); // both failed: use the default, unsaved
};
