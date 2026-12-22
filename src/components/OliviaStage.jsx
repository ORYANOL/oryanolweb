import React, { useEffect, useRef, useState } from 'react';

const LEAVE_MS = 260;

// Moves from one screen to the next: the old one slides away while the new one arrives.
// `id` names the screen; `back` reverses the direction.
const OliviaStage = ({ id, back, children }) => {
    const latest = useRef({ id, node: children });
    const [current, setCurrent] = useState(id);
    const [leaving, setLeaving] = useState(null);

    if (id !== current) {
        setLeaving(latest.current);
        setCurrent(id);
    }

    useEffect(() => { latest.current = { id, node: children }; });

    useEffect(() => {
        if (!leaving) return undefined;
        const timer = setTimeout(() => setLeaving(null), LEAVE_MS);
        return () => clearTimeout(timer);
    }, [leaving]);

    return (
        <div className={`ol-stage ${back ? 'is-back' : ''}`}>
            {leaving && leaving.id !== id && (
                <div key={leaving.id} className="ol-screen is-leaving" inert aria-hidden="true">{leaving.node}</div>
            )}
            <div key={id} className="ol-screen">{children}</div>
        </div>
    );
};

export default OliviaStage;
