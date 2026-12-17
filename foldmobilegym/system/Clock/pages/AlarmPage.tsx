import React, { useState } from 'react';
import type { Alarm } from '../types';
import { strings } from '../res/strings';
import { stringsEn } from '../res/strings.en';
import { useSampleText } from '@/os/useSampleText';
import { samplesEn } from '../res/samples.en';
import { useAppStrings } from '../../../os/useAppStrings';
import { useClockGestures } from '../hooks/useClockGestures';
import { useAlarmRuntime } from '../alarmRuntime';
import { useAlarmInteractionOwner } from '../hooks/useAlarmInteractionOwner';
import { CollapsingToolbar, CollapsingLargeTitle, TOOLBAR_SPACER_HEIGHT } from '../../../os/components/CollapsingToolbar';
import { IcAlarm, IcClose, IcCheck, IcList, IcMoreVert, IcAdd } from '../res/icons';
import { Switch } from '../components/Switch';
import { formatAlarmTime, getRepeatLabel, getNextAlarmText } from '../utils';
import { useClockNow } from '../hooks/useClockNow';

const AlarmItem: React.FC<{
  alarm: Alarm;
  selectionMode: boolean;
  selected: boolean;
  onToggle: () => void;
  onSelectToggle: () => void;
  onSelectionStart: () => void;
  onEdit?: () => void;
}> = ({ alarm, selectionMode, selected, onToggle, onSelectToggle, onSelectionStart, onEdit }) => {
  const s = useAppStrings(strings, stringsEn);
  const display = useSampleText(samplesEn);
  const { bindLongPress, bindTap } = useClockGestures();

  return (
    <div
      data-enabled={alarm.enabled}
      className={`clock-alarm-card bg-app-surface rounded-2xl px-4 py-4 flex items-center justify-between ${selectionMode && selected ? 'bg-blue-50' : ''}`}
      {...bindLongPress('alarm.item.selection.enter', { params: { alarmId: alarm.id }, duration: 450, onTrigger: () => onSelectionStart() })}
      onClick={() => { if (selectionMode) onSelectToggle(); }}
      onContextMenu={(e) => {
        if (!selectionMode) {
          e.preventDefault();
          onSelectionStart();
        }
      }}
    >
      <button
        type="button"
        className="flex flex-col text-left flex-1 min-w-0"
        {...bindTap('alarm.item.edit.open', { params: { alarmId: alarm.id }, onTrigger: () => { if (!selectionMode) onEdit?.(); } })}
      >
        <span className="clock-alarm-time text-[26px] font-medium text-app-text">{formatAlarmTime(alarm.hour, alarm.minute)}</span>
        <span className="text-[15px] text-gray-400">
          {getRepeatLabel(alarm.repeat, s)}
          {alarm.note ? `｜${display(alarm.note)}` : ''}
        </span>
      </button>
      {selectionMode ? (
        <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${selected ? 'bg-app-primary text-white' : 'border border-gray-300 text-transparent'}`}>
          <IcCheck size={16} />
        </div>
      ) : (
        <div onClick={e => e.stopPropagation()}>
          <Switch value={alarm.enabled} onChange={onToggle} />
        </div>
      )}
    </div>
  );
};

const AlarmRingingEntry: React.FC = () => {
  const display = useSampleText(samplesEn);
  const occurrences=useAlarmRuntime(state=>state.occurrences),s=useAppStrings(strings,stringsEn),{bindTap}=useClockGestures();
  const active=useAlarmInteractionOwner('alarm-ringing-entry');
  return <>{occurrences.map(occurrence=>{
    const props=bindTap('alarm.ringing.open',{params:{ringId:occurrence.id}});
    return <button key={occurrence.id} type="button" className="mx-4 mb-3 rounded-2xl bg-app-surface border border-app-primary p-4 text-app-primary text-left" {...props}
      onClick={event=>{if(active()&&useAlarmRuntime.getState().occurrences.some(item=>item.id===occurrence.id))props.onClick?.(event);}}>
      {s.alarm_ringing_title} · {formatAlarmTime(occurrence.alarm.hour,occurrence.alarm.minute)}{occurrence.alarm.note?` · ${display(occurrence.alarm.note)}`:''}
    </button>;
  })}</>;
};

export const AlarmPage: React.FC<{
  alarms: Alarm[];
  selectionMode: boolean;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onOpenAdd: () => void;
  onOpenMenu: () => void;
  menuOpen: boolean;
  onEdit: (alarm: Alarm) => void;
  onSelectToggle: (id: string) => void;
  onSelectionStart: (id: string) => void;
  onToggleSelectAll: () => void;
  onDeleteSelected: () => void;
}> = ({
  alarms,
  selectionMode,
  selectedIds,
  onToggle,
  onOpenAdd,
  onOpenMenu,
  menuOpen,
  onEdit,
  onSelectToggle,
  onSelectionStart,
  onToggleSelectAll,
  onDeleteSelected,
}) => {
  const s = useAppStrings(strings, stringsEn);
  const { bindTap, bindBack } = useClockGestures();
  const ownsCancel = useAlarmInteractionOwner('alarm-selection-cancel');
  const cancelProps = bindBack();
  const [scrollTop, setScrollTop] = useState(0);
  const now = useClockNow();
  const hasAlarms = alarms.length > 0;
  const allOff = hasAlarms && alarms.every(alarm => !alarm.enabled);
  const nextAlarmText = allOff ? s.alarm_all_off : getNextAlarmText(alarms, s.alarm_no_alarms, s.alarm_rings_in_hours_infix, s.alarm_rings_in_minutes_suffix, now, s.alarm_schedule_unavailable);
  const isAllSelected = hasAlarms && selectedIds.size === alarms.length;

  const displayTitle = selectionMode ? `${s.selected_count_prefix}${selectedIds.size}${s.selected_count_suffix}` : s.alarm_tab;

  return (
    <div className="h-full w-full bg-app-bg relative flex flex-col">
      <CollapsingToolbar
        title={displayTitle}
        scrollTop={scrollTop}
        alwaysShowSmallTitle={selectionMode}
        bgClass="bg-app-bg"
        leftContent={selectionMode ? (
          <button aria-label={s.cancel} data-clock-selection-cancel="alarms" {...cancelProps} className="w-10 h-10 flex items-center justify-center -ml-2 active:opacity-60" onClick={event => { if (ownsCancel()) cancelProps.onClick?.(event); }}>
            <IcClose size={28} className="text-app-text" />
          </button>
        ) : undefined}
        rightContent={selectionMode ? (
          <button onClick={onToggleSelectAll} className="w-10 h-10 flex items-center justify-center active:opacity-60">
            <IcList size={28} className={isAllSelected ? 'text-app-primary' : 'text-gray-400'} />
          </button>
        ) : (
          <button type="button" aria-label={s.toolbar_more} aria-haspopup="menu" aria-expanded={menuOpen}
            className="w-10 h-10 flex items-center justify-center active:opacity-60"
            {...bindTap('alarm.menu.open', { onTrigger: onOpenMenu })}>
            <IcMoreVert size={26} className="text-app-text" strokeWidth={1.5} />
          </button>
        )}
      />

      <div
        data-scroll-container="main" data-scroll-direction="vertical"
        className="h-full overflow-y-auto no-scrollbar"
        onScroll={e => setScrollTop((e.target as HTMLDivElement).scrollTop)}
      >
        <div style={{ height: TOOLBAR_SPACER_HEIGHT }} />
        <CollapsingLargeTitle title={displayTitle} scrollTop={scrollTop} />
        {!selectionMode&&<div className="flex flex-col"><AlarmRingingEntry/></div>}
        {hasAlarms ? (
          <>
            <div className="clock-alarm-summary min-h-[140px] mb-8 flex items-center justify-center px-6">
              <div className="text-[26px] font-medium text-black text-center">{nextAlarmText}</div>
            </div>
            <div className="clock-alarm-list px-4 flex flex-col gap-3 pb-32">
              {alarms.map(alarm => (
                <AlarmItem
                  key={alarm.id}
                  alarm={alarm}
                  selectionMode={selectionMode}
                  selected={selectedIds.has(alarm.id)}
                  onToggle={() => onToggle(alarm.id)}
                  onSelectToggle={() => onSelectToggle(alarm.id)}
                  onSelectionStart={() => onSelectionStart(alarm.id)}
                  onEdit={() => onEdit(alarm)}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center text-gray-400 mt-32">
            <div className="w-14 h-14 rounded-2xl bg-[#edf2f7] flex items-center justify-center mb-3">
              <IcAlarm size={26} className="text-blue-400" />
            </div>
            <div className="text-[16px]">{s.alarm_no_alarm_set}</div>
          </div>
        )}
      </div>

      {!selectionMode ? (
        <button
          {...bindTap('alarm.add.open', { onTrigger: onOpenAdd })}
          className="clock-alarm-add absolute bottom-[112px] right-10 w-14 h-14 rounded-full bg-app-surface text-app-primary flex items-center justify-center shadow-lg"
        >
          <IcAdd size={26} />
        </button>
      ) : null}
    </div>
  );
};
