import { useLocale } from '@/os/locale';
import { profileText } from '../../../res/profileText';
import React, { useState, useEffect, useRef } from 'react';
import { useWechatStrings } from '../../../hooks/useWechatStrings';
import { useWechatStore } from '../../../state';
import { useShallow } from 'zustand/react/shallow';
import { useWechatGestures } from '../../../hooks/useWechatGestures';

export const SignaturePage = () => {
    const { user, updateUser, setRightAction } = useWechatStore(useShallow(s => ({
        user: s.user,
        updateUser: s.updateUser,
        setRightAction: s.setRightAction,
    })));
    const { back } = useWechatGestures();
    const t = useWechatStrings();
    const profile = profileText(user, useLocale());
    const [draft, setDraft] = useState<string | null>(null);
    const signature = draft ?? profile.signature;
    const signatureRef = useRef(draft);

    useEffect(() => {
        signatureRef.current = draft;
    }, [draft]);

    useEffect(() => {
        setRightAction({
            id: 'profile.signature.submit',
            onTrigger: () => {
                if (signatureRef.current !== null) updateUser({ signature: signatureRef.current });
                back();
            },
        });
        return () => setRightAction(null);
    }, [updateUser, setRightAction, back]);

    return (
        <div className="min-h-full bg-app-bg p-4">
            <input 
                type="text" 
                value={signature}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t.profile_signature_placeholder}
                className="w-full bg-transparent border-b border-app-primary py-2 text-lg focus:outline-none" 
                autoFocus
            />
            <div className="text-right text-(--app-c-settings-item-chevron) text-sm mt-2">{30 - signature.length}</div>
        </div>
    );
};
