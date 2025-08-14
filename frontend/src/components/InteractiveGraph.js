// src/components/InteractiveGraph.js
import React, { useRef } from 'react';
import { Line } from 'react-chartjs-2';
import 'chart.js/auto';

import '../styles/Dashboard.css'; // contains .graph-container, etc.

/**
 * InteractiveGraph
 *
 * Props:
 *  - dataPoints: array of { timestamp: Date|string|number, value: number }
 *  - label:      string label (e.g. "Battery Level (%)")
 *  - color:      string (Chart.js color)
 *  - readOnly:   boolean; if false, clicking on the chart emits onClickLevel(percent)
 *  - onClickLevel: function(percent: 1–100)
 *  - currentLevel: (optional) number 0–100; draws a horizontal line at current level
 */
export default function InteractiveGraph({
    dataPoints,
    label,
    color,
    readOnly,
    onClickLevel,
    currentLevel = null,
}) {
    // Make sure useRef is imported above
    const chartRef = useRef(null);

    // 1) Build labels (time) and values (number)
    const labels = dataPoints.map((pt) =>
        new Date(pt.timestamp).toLocaleTimeString()
    );
    const values = dataPoints.map((pt) => pt.value);

    const datasetArray = [
        {
            label,
            data: values,
            fill: false,
            tension: 0.1,
            borderColor: color || 'rgba(75,192,192,1)',
            backgroundColor: color || 'rgba(75,192,192,0.4)',
            pointRadius: 3,
            pointHoverRadius: 6,
        },
    ];

    // Plugin: draw an orange dashed line at currentLevel
    const nowHorzLine = {
        id: 'horizontalLinePlugin',
        afterDraw: (chart) => {
            if (currentLevel === null) return;
            const yScale = chart.scales.y;
            const yPixel = yScale.getPixelForValue(currentLevel);
            const ctx = chart.ctx;
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(chart.chartArea.left, yPixel);
            ctx.lineTo(chart.chartArea.right, yPixel);
            ctx.lineWidth = 2;
            ctx.strokeStyle = 'rgba(255, 165, 0, 0.75)'; // orange
            ctx.setLineDash([6, 4]);
            ctx.stroke();
            ctx.restore();
        },
    };

    /** 
     * Convert the native mouse event’s Y coordinate into a percentage (1–100).
     * - evt.native is the mouse event
     * - chartRef.current is the Chart.js instance
     */
    const handleClick = (evt) => {
        if (readOnly || !onClickLevel) return;
        const chart = chartRef.current;
        if (!chart) return;

        // 1) Get the <canvas> element & its bounding rect
        const canvas = chart.canvas;
        const rect = canvas.getBoundingClientRect();

        // 2) Extract the native event’s clientY
        const mouseY = evt.native.clientY;

        // 3) Compute pixel relative to top of chart area
        const yPixel = mouseY - rect.top;

        // 4) Ask Chart.js to convert pixel → value
        const yValue = chart.scales.y.getValueForPixel(yPixel);

        // 5) Clamp between 1 and 100
        let percent = Math.round(yValue);
        if (percent < 1) percent = 1;
        if (percent > 100) percent = 100;

        onClickLevel(percent);
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { position: 'top', labels: { font: { size: 14 } } },
            tooltip: { mode: 'index', intersect: false },
        },
        interaction: { mode: 'nearest', axis: 'x', intersect: false },
        scales: {
            x: {
                title: { display: true, text: 'Time', font: { size: 14 } },
                ticks: { maxRotation: 45, minRotation: 45 },
            },
            y: {
                title: { display: true, text: label, font: { size: 14 } },
                min: 0,
                max: 100,
            },
        },
        // Only attach the click handler if readOnly is false
        onClick: readOnly ? undefined : handleClick,
    };

    return (
        <div className="graph-container">
            <Line
                ref={chartRef}
                data={{ labels, datasets: datasetArray }}
                options={options}
                plugins={currentLevel !== null ? [nowHorzLine] : []}
            />
        </div>
    );
}
