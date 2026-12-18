import { useBilibiliSampleText } from '../hooks/useSampleText';
import React, { useState, useEffect } from 'react';
import { IcSearch, IcGaming, IcMail, IcMenu, IcMonitorPlay, IcMoreVertical } from '../res/icons';
const Search = IcSearch, Gamepad2 = IcGaming, Mail = IcMail, Menu = IcMenu, MonitorPlay = IcMonitorPlay, MoreVertical = IcMoreVertical;
import type { BilibiliVideo } from '../data';
import { useVideos } from '../hooks/useData';

import { RECOMMEND_DATA } from '../data/recommendData';
import { useBilibiliStore } from '../state';
import { LiveTab } from './home_tabs/LiveTab';
import { HotTab } from './home_tabs/HotTab';
import { AnimeTab } from './home_tabs/AnimeTab';
import { MovieTab } from './home_tabs/MovieTab';

import { useBilibiliGestures } from '../hooks/useBilibiliGestures';
import { BilibiliDanmakuIcon } from '../res/icons';
import { useLocale } from '@/apps/Bilibili/locale';
import { useBilibiliStrings } from '../hooks/useBilibiliStrings';
import { formatBilibiliStat } from '../utils/localize';
import '../reference.css';

const formatDuration = (val: number | string | undefined) => {
    if (!val) return '00:00';
    // If already formatted (contains colon), return as is
    if (typeof val === 'string' && val.includes(':')) return val;

    // Convert seconds to MM:SS or HH:MM:SS
    const seconds = typeof val === 'string' ? parseInt(val) : val;
    if (isNaN(seconds)) return '00:00';

    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;

    if (h > 0) {
        return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};




const VideoCard: React.FC<{ video: BilibiliVideo; locale: 'zh-Hans' | 'en'; adLabel: string }> = ({ video, locale, adLabel }) => {
    const coverSrc = typeof video.cover === 'string' && !video.cover.startsWith('#') ? video.cover : '';
    const { bindTap } = useBilibiliGestures();
  const sampleText = useBilibiliSampleText();

    return (
        <div
            className="bg-app-surface rounded-lg overflow-hidden shadow-sm flex flex-col h-full active:scale-95"
            style={{ transition: 'transform var(--app-duration-quick) var(--app-easing-standard)' }}
            {...bindTap('video.open', { params: { bvid: video.id } })}
        >
            <div className="relative aspect-video bg-gray-200">
                {coverSrc ? (
                    <img
                        src={coverSrc}
                        alt={sampleText(video.title ?? '')}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full bg-gray-200" />
                )}

                <div className="absolute bottom-1 left-2 text-[10px] text-white flex items-center gap-2 drop-shadow-md">
                    <div className="flex items-center gap-0.5">
                        <MonitorPlay size={10} />
                        {formatBilibiliStat(video.plays, locale)}
                    </div>
                    <div className="flex items-center gap-0.5">
                        <BilibiliDanmakuIcon className="scale-75" />
                        {formatBilibiliStat(video.danmaku, locale)}
                    </div>
                </div>
                <div className="absolute bottom-1 right-2 text-[10px] text-white drop-shadow-md">
                    {formatDuration(video.duration)}
                </div>
            </div>
            <div className="p-2 flex flex-col flex-1 justify-between">
                <h3 className="text-sm font-medium line-clamp-2 text-app-text leading-snug">
                    {sampleText(video.title ?? '')}
                </h3>
                <div className="flex items-center justify-between mt-2 text-xs text-app-text-muted">
                    <div className="flex items-center gap-1">
                        {video.isAd && <span className="border border-[#9499A0] rounded px-0.5 text-[9px]">{adLabel}</span>}
                        <span className="truncate max-w-[80px]">{sampleText(video.author ?? '')}</span>
                    </div>
                    <button className="text-gray-400">
                        <MoreVertical size={12} />
                    </button>
                </div>
            </div>
        </div>
    );
};

interface HomePageProps {
    activeTab?: string;
}

export const HomePage: React.FC<HomePageProps> = ({ activeTab: urlTab = 'recommend' }) => {
    const user = useBilibiliStore(s => s.user);
    const { bindTap } = useBilibiliGestures();
    const VIDEO_DATA = useVideos();
    const locale = useLocale();
    const s = useBilibiliStrings();
    const text = locale === 'en'
        ? {
            tabNewJourney: 'New Era',
            newYearComingSoon: 'New Year special coming soon',
            searchHint: 'Perfect Match',
            ad: 'Ad',
        }
        : {
            tabNewJourney: '新征程',
            newYearComingSoon: '跨年晚会 敬请期待',
            searchHint: '梦幻情侣',
            ad: '广告',
        };
    const tabs: Array<{ key: string; label: string; disabled?: boolean }> = [
        { key: 'live', label: s.tab_live },
        { key: 'recommend', label: s.tab_recommended },
        { key: 'hot', label: s.tab_hot },
        { key: 'anime', label: s.tab_anime },
        { key: 'movie', label: s.tab_film_tv },
        { key: 'newyear', label: text.tabNewJourney, disabled: true },
    ];
    const activeTab = tabs.some((tab) => tab.key === urlTab) ? urlTab : 'recommend';

    const getUniqueVideos = () => {
        const sourceData = RECOMMEND_DATA.length > 0 ? RECOMMEND_DATA : VIDEO_DATA;
        return sourceData.map(v => VIDEO_DATA.find(vd => vd.id === v.id) || v);
    };

    const [videos, setVideos] = useState<BilibiliVideo[]>(getUniqueVideos());

    // Reset scroll when tab changes
    // ...

    useEffect(() => {
        if (activeTab === 'recommend') {
            setVideos(getUniqueVideos());
        } else if (activeTab === 'hot') {
            // 热门也用 V2 data，但在 HotTab 组件里处理展示逻辑
            setVideos(getUniqueVideos());
        }
    }, [activeTab, VIDEO_DATA]);

    const renderContent = () => {
        switch (activeTab) {
            case 'live': return <LiveTab />;
            case 'hot': return <HotTab />;
            case 'anime': return <AnimeTab />;
            case 'movie': return <MovieTab />;
            case 'newyear': return <div className="p-10 text-center text-gray-500">{text.newYearComingSoon}</div>;
            case 'recommend':
            default:
                return (
                    <div className="bili-recommend-feed">
                        <div className="bili-recommend-grid grid gap-2 p-2 pb-20">
                            {videos.map((video: BilibiliVideo) => (
                                <VideoCard key={video.id} video={video} locale={locale} adLabel={text.ad} />
                            ))}
                        </div>
                    </div>
                );
        }
    };

    return (
        <div className="bili-home-reference flex flex-col h-full bg-app-bg pt-0">
            {/* Top Header */}
            <div className="bili-home-toolbar px-3 flex items-center gap-3 bg-app-surface pt-10 pb-2 text-[15px]">
                <div className="w-9 h-9 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 border border-gray-100">
                    <img src={user.avatar} alt="avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div
                    {...bindTap('search.open')}
                    className="flex-1 h-8 bg-gray-100 rounded-full flex items-center px-3 gap-2 text-gray-400 active:scale-95 transition-transform origin-center"
                >
                    <Search size={16} />
                    <span className="text-base truncate">{text.searchHint}</span>
                </div>
                <div className="bili-home-utility">
                    <Gamepad2 size={24} className="text-gray-600" />
                    <Mail size={24} className="text-gray-600" />
                </div>
            </div>

            {/* Tabs */}
            <div className="bili-home-categories bg-app-surface flex items-center border-b border-gray-100">
                <div className="flex-1 min-w-0 overflow-x-auto no-scrollbar">
                    <div className="flex items-center">
                        {tabs.map(tab => {
                            const isActive = activeTab === tab.key;
                            const isDisabled = Boolean(tab.disabled);
                            return (
                                <button
                                    key={tab.key}
                                    {...(isActive || isDisabled ? {} : bindTap('home.tab.switch', { params: { tab: tab.key } }))}
                                    className={`flex-shrink-0 px-3 py-2 text-[16px] font-medium whitespace-nowrap relative text-center ${isActive ? 'text-app-primary' : 'text-gray-600'} ${isDisabled ? 'opacity-60 pointer-events-none' : ''}`}
                                >
                                    {tab.label}
                                    {isActive && (
                                        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-app-primary rounded-full" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div className="px-2 text-gray-600 flex-none" {...bindTap('partitions.open')}>
                    <Menu size={20} />
                </div>
            </div>

            {/* Content Feed */}
            <div 
                className="flex-1 overflow-y-auto no-scrollbar bg-app-bg"
                data-scroll-container="main"
                data-scroll-direction="vertical"
            >
                {renderContent()}
            </div>
        </div>
    );
};
