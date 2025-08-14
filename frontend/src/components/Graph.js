// src/components/Graph.js
import React from 'react';
import { Line } from 'react-chartjs-2';
import 'chart.js/auto';
import '../styles/Dashboard.css'; // contains .graph-container, etc.

/**
 * Reusable Graph component (read-only)
 *
 * Props:
 *  - dataPoints: array of objects, each with { timestamp: Date|string|number, value: number }
 *                or { timestamp: Date|string|number, level: number }
 *  - label:      string to show in legend (e.g. "Temperature (°C)" or "Battery Level (%)")
 *  - xFormatter: optional fn to format a timestamp
 *                default: (ts) => new Date(ts).toLocaleTimeString()
 *  - color:      optional string (Chart.js color). Fallback: teal‐ish.
 */
export default function Graph({
    dataPoints,
    label,
    xFormatter = (ts) => new Date(ts).toLocaleTimeString(),
    color,
}) {
    const labels = dataPoints.map((pt) => xFormatter(pt.timestamp));
    const dataValues = dataPoints.map((pt) =>
        typeof pt.value !== 'undefined' ? pt.value : pt.level
    );

    const chartData = {
        labels,
        datasets: [
            {
                label,
                data: dataValues,
                fill: false,
                tension: 0.1,
                borderColor: color || 'rgba(75,192,192,1)',
                backgroundColor: color || 'rgba(75,192,192,0.4)',
                pointRadius: 3,
                pointHoverRadius: 6,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                labels: { font: { size: 14 } },
            },
            tooltip: {
                mode: 'index',
                intersect: false,
            },
        },
        interaction: {
            mode: 'nearest',
            axis: 'x',
            intersect: false,
        },
        scales: {
            x: {
                title: {
                    display: true,
                    text: 'Time',
                    font: { size: 14 },
                },
                ticks: { maxRotation: 45, minRotation: 45 },
            },
            y: {
                title: {
                    display: true,
                    text: label,
                    font: { size: 14 },
                },
            },
        },
    };

    return (
        <div className="graph-container">
            <Line data={chartData} options={options} />
        </div>
    );
}
