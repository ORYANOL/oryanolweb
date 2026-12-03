import React, { useState, useEffect } from 'react';
import '../styles/FuelCalculator.css';

const PRICE_KEY = 'fuelcalc.pricePence';

const loadPrice = () => {
    try {
        return localStorage.getItem(PRICE_KEY) || '';
    } catch {
        return '';
    }
};

const FuelCalculator = () => {
    const [distance, setDistance] = useState(100);
    const [mpg, setMpg] = useState(30);
    const [isKilometers, setIsKilometers] = useState(false);
    const [priceInput, setPriceInput] = useState(loadPrice); // pence per litre, kept as text so it can be empty

    const LITERS_PER_GALLON = 3.78541;
    const KM_PER_MILE = 1.60934;

    // Derived directly (not in an effect) so the litres, cost and unit label always agree.
    const distanceInMiles = isKilometers ? distance / KM_PER_MILE : distance;
    const fuelConsumption = (distanceInMiles / mpg) * LITERS_PER_GALLON;

    useEffect(() => {
        try {
            localStorage.setItem(PRICE_KEY, priceInput);
        } catch {
            // Storage unavailable; the price just won't be remembered.
        }
    }, [priceInput]);

    const pricePence = parseFloat(priceInput) || 0;
    const hasPrice = pricePence > 0;
    const tripCost = (fuelConsumption * pricePence) / 100; // pounds
    const pencePerUnit = distance > 0 ? (tripCost * 100) / distance : 0;
    const unitName = isKilometers ? 'km' : 'mile';

    return (
        <div className="fuel-calculator-container">
            <div className="input-group">
                <div className="input-header">
                    <label className="label">Distance</label>
                    <div className="toggle-container">
                        <label className="toggle-switch">
                            <input
                                type="checkbox"
                                checked={isKilometers}
                                onChange={() => setIsKilometers(!isKilometers)}
                            />
                            <span className="toggle-slider">
                                <span className="toggle-circle"></span>
                            </span>
                        </label>
                    </div>
                </div>
                <input
                    type="number"
                    min="0"
                    value={distance}
                    onChange={(e) => setDistance(parseFloat(e.target.value) || 0)}
                    className="number-input"
                />
            </div>

            <div className="input-group">
                <div className="input-header">
                    <span className="label">Fuel Efficiency (MPG)</span>
                    <span className="mpg-value">{mpg} MPG</span>
                </div>
                <input
                    type="range"
                    min="10"
                    max="100"
                    value={mpg}
                    onChange={(e) => setMpg(parseInt(e.target.value))}
                    className="slider"
                />
            </div>

            <div className="input-group">
                <div className="input-header">
                    <label className="label" htmlFor="fuel-price">Fuel Price</label>
                    <span className="mpg-value">{hasPrice ? `${pricePence.toFixed(1)}p / L` : ''}</span>
                </div>
                <div className="price-input-wrap">
                    <input
                        id="fuel-price"
                        type="number"
                        min="0"
                        step="0.1"
                        inputMode="decimal"
                        placeholder="e.g. 140"
                        value={priceInput}
                        onChange={(e) => setPriceInput(e.target.value)}
                        className="number-input"
                    />
                    <span className="price-unit">pence / litre</span>
                </div>
            </div>

            <div className="results">
                <h3 className="results-title">Fuel Consumption</h3>
                <p className="results-value">{fuelConsumption.toFixed(1)} L</p>
            </div>

            <div className="results results-cost">
                <h3 className="results-title">Estimated Cost</h3>
                <p className="results-value">{hasPrice ? `£${tripCost.toFixed(2)}` : '£–'}</p>
                <p className="results-sub">
                    {hasPrice
                        ? `${pencePerUnit.toFixed(1)}p per ${unitName}`
                        : 'Enter a fuel price above'}
                </p>
            </div>

            <p className="summary">
                A {mpg} MPG vehicle will consume {fuelConsumption.toFixed(1)} liters of fuel
                to travel {distance} {isKilometers ? 'kilometers' : 'miles'}.
                {hasPrice && ` At ${pricePence.toFixed(1)}p per litre, that costs £${tripCost.toFixed(2)}.`}
            </p>
        </div>
    );
};

export default FuelCalculator;
