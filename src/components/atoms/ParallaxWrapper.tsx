import { useRef, useCallback, useEffect, useState, ReactNode } from 'react';
import useIsMobile from '../../lib/hooks/useIsMobile';

export interface ParallaxWrapperProps {
    children: ReactNode;
    multiplier?: number;
    className?: string;
    innerClassName?: string;
    overlay?: ReactNode;
    disableActiveScale?: boolean;
}

export default function ParallaxWrapper(props: ParallaxWrapperProps) {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const rectRef = useRef<DOMRect | null>(null);
    const frameIdRef = useRef<number | null>(null);
    const [isHovered, setIsHovered] = useState(false);
    const isMobile = useIsMobile();

    const multiplier = props.multiplier || 10;

    useEffect(() => {
        rectRef.current = null;
    }, [multiplier]);

    useEffect(() => {
        return () => {
            if (frameIdRef.current) {
                cancelAnimationFrame(frameIdRef.current);
            }
        };
    }, []);

    const handleMouseEnter = useCallback(() => {
        setIsHovered(true);
        if (wrapperRef.current) {
            rectRef.current = wrapperRef.current.getBoundingClientRect();
        }
    }, []);

    const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        if (!wrapperRef.current) return;
        if (!rectRef.current) {
            rectRef.current = wrapperRef.current.getBoundingClientRect();
        }

        const rect = rectRef.current;
        if (rect.width === 0 || rect.height === 0) return;

        // Calculate X and Y coordinates relative to the center of the element, clamped to [-1, 1]
        const rawX = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
        const rawY = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);
        const x = Math.max(-1, Math.min(1, rawX));
        const y = Math.max(-1, Math.min(1, rawY));

        if (frameIdRef.current) {
            cancelAnimationFrame(frameIdRef.current);
        }

        frameIdRef.current = requestAnimationFrame(() => {
            if (wrapperRef.current) {
                wrapperRef.current.style.setProperty('--parallax-x', `${x}`);
                wrapperRef.current.style.setProperty('--parallax-y', `${y}`);
            }
        });
    }, []);

    const handleMouseLeave = useCallback(() => {
        setIsHovered(false);
        rectRef.current = null;
        if (frameIdRef.current) {
            cancelAnimationFrame(frameIdRef.current);
        }
        if (!wrapperRef.current) return;
        wrapperRef.current.style.setProperty('--parallax-x', `0`);
        wrapperRef.current.style.setProperty('--parallax-y', `0`);
    }, []);

    const scaleClass = props.disableActiveScale ? '' : 'active:scale-95';
    const defaultWidth = props.className?.includes('w-') ? '' : 'w-fit';
    const defaultHeight = props.className?.includes('h-') ? '' : 'h-fit';
    const wrapperClasses = `${defaultWidth} ${defaultHeight} transition-transform duration-150 ${scaleClass} ${props.className || ''}`.trim().replace(/\s+/g, ' ');

    if (isMobile) {
        return (
            <div className={wrapperClasses}>
                <div className={`h-full w-full ${props.innerClassName || ''}`}>
                    {props.children}
                </div>
                {props.overlay}
            </div>
        );
    }

    return (
        <div
            ref={wrapperRef}
            onMouseEnter={handleMouseEnter}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ '--parallax-x': 0, '--parallax-y': 0 } as React.CSSProperties}
            className={wrapperClasses}
        >
            <div
                className={`h-full w-full will-change-transform ${isHovered ? 'transition-transform duration-75 ease-out' : 'transition-transform duration-300 ease-out'} ${props.innerClassName || ''}`}
                style={{ transform: `translate3d(calc(var(--parallax-x) * ${multiplier}px), calc(var(--parallax-y) * ${multiplier}px), 0)` }}
            >
                {props.children}
            </div>
            {props.overlay}
        </div>
    );
}
