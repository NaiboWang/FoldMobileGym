import { useEffect, useState } from 'react';
import { useLocale } from '@/os/locale';
import { getStationsSync, loadStations } from '../data/loader';
import { samplesEn } from '../res/samples.en';

let stationNames: Map<string, string> | undefined;
function stationIndex() {
  const stations = getStationsSync();
  if (stations && !stationNames) {
    stationNames = new Map(stations.map(({ name, pinyin }) =>
      [name, pinyin ? pinyin[0].toUpperCase() + pinyin.slice(1) : name]));
  }
  return stationNames;
}

// Use the station list's romanization without changing query or filter values.
export function useRailwayLabel() {
  const locale = useLocale();
  const [names, setNames] = useState(stationIndex);
  useEffect(() => {
    if (locale !== 'en' || names) return;
    let active = true;
    void loadStations().then(() => {
      if (active) setNames(stationIndex());
    }).catch(() => { /* Keep the source station name if offline. */ });
    return () => { active = false; };
  }, [locale, names]);
  return (text: string) => {
    if (locale !== 'en') return text;
    return samplesEn.get(text) ?? names?.get(text)
      ?? text.replace(/(\d+)小时/g, '$1h ').replace(/(\d+)分$/, '$1m');
  };
}
