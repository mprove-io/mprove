// ECharts dimensions are CSS pixels. Preserve their visual size at 150% browser zoom.
export const chartDensity = 2 / 3;

export const chartGrid = {
  left: 30 * chartDensity,
  right: 36 * chartDensity,
  top: 95 * chartDensity,
  bottom: 16 * chartDensity,
  containLabel: true
};

export const chartLegendStyle = {
  top: 20 * chartDensity,
  padding: 0,
  itemGap: 10 * chartDensity,
  itemWidth: 25 * chartDensity,
  itemHeight: 14 * chartDensity,
  textStyle: {
    fontSize: 18 * chartDensity,
    fontFamily: "'Montserrat', sans-serif"
  }
};

export const chartXAxisLabelStyle = {
  fontSize: 13 * chartDensity,
  margin: 8 * chartDensity
};

export const chartYAxisLabelStyle = {
  fontSize: 14 * chartDensity,
  margin: 8 * chartDensity
};

export const chartTooltipStyle = {
  borderWidth: chartDensity,
  padding: 10 * chartDensity,
  textStyle: {
    fontSize: 14 * chartDensity
  }
};
