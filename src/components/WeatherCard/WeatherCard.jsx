import "./WeatherCard.css";
import { weatherOptions } from "../../utils/constants";
import { useContext } from "react";
import CurrentTemperatureUnitContext from "../../contexts/CurrentTemperatureUnitContext";

function WeatherCard({ weatherData }) {
  const { currentTemperatureUnit } = useContext(CurrentTemperatureUnitContext);
  const isLoading = weatherData.city === "";

  const filteredOptions = weatherOptions.filter((option) => {
    return (
      option.day === weatherData.isDay &&
      option.condition === weatherData.condition
    );
  });
  const weatherOptionUrl = filteredOptions[0]?.url;
  return (
    <section className="weather-card">
      <p className="weather-card__temp">
        {isLoading ? (
          "Finding your location..."
        ) : (
          <>
            {weatherData.temp[currentTemperatureUnit]} &deg;{" "}
            {currentTemperatureUnit}
          </>
        )}
      </p>
      {!isLoading && (
        <img
          src={weatherOptionUrl}
          alt={`${weatherData.condition} ${weatherData.isDay ? "day" : "night"} weather`}
          className="weather-card__image"
        />
      )}
    </section>
  );
}

export default WeatherCard;
