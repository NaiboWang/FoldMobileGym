import { useLocale } from '@/os/locale';
import { profileText } from '../../../res/profileText';
import React, { useState, useEffect, useRef } from 'react';
import { useWechatStrings } from '../../../hooks/useWechatStrings';
import { useWechatStore } from '../../../state';
import { useShallow } from 'zustand/react/shallow';
import { useWechatGestures } from '../../../hooks/useWechatGestures';

export const ChangeNamePage = () => {
    const { user, updateUser, setRightAction } = useWechatStore(useShallow(s => ({
        user: s.user,
        updateUser: s.updateUser,
        setRightAction: s.setRightAction,
    })));
    const { back } = useWechatGestures();
    const t = useWechatStrings();
    const profile = profileText(user, useLocale());
    const [draft, setDraft] = useState<string | null>(null);
    const name = draft ?? profile.name;
    
    // Critical Fix: Use ref to hold current value.
    const nameRef = useRef(draft);

    useEffect(() => {
        nameRef.current = draft;
    }, [draft]);

    useEffect(() => {
        // Register the Save action only once
        setRightAction({
            id: 'profile.name.submit',
            onTrigger: () => {
                if (nameRef.current !== null) updateUser({ name: nameRef.current });
                back();
            },
        });
        // Cleanup on unmount
        return () => setRightAction(null);
    }, [updateUser, setRightAction, back]);

    return (
        <div className="min-h-full bg-app-bg p-4">
            <input 
                type="text" 
                value={name}
                onChange={(e) => setDraft(e.target.value)}
                className="w-full bg-transparent border-b border-app-primary py-2 text-lg focus:outline-none" 
                autoFocus
            />
            <p className="text-(--app-c-common-text-hint) text-sm mt-2">{t.profile_name_hint}</p>
        </div>
    );
};
