import GithubIcon from '../../assets/github.svg?react'
import InstagramIcon from '../../assets/instagram.svg?react'
import LinkedinIcon from '../../assets/linkedin.svg?react'
import WordpressIcon from '../../assets/wordpress.svg?react'
import useIsMobile from '../../lib/hooks/useIsMobile'
import { ANIMATION_DURATION_MS } from '../../data/constants';
import ParallaxWrapper from '../atoms/ParallaxWrapper';

const socialLinks = [
    {
        name: 'GitHub',
        url: 'https://github.com/aamirhatim',
        icon: GithubIcon,
    },
    {
        name: 'LinkedIn',
        url: 'https://linkedin.com/in/aamirhatim',
        icon: LinkedinIcon,
    },
    {
        name: 'Instagram',
        url: 'https://instagram.com/aamirhatim',
        icon: InstagramIcon,
    },
    {
        name: 'WordPress',
        url: 'https://aamirhatim.wordpress.com',
        icon: WordpressIcon,
    },
];

export default function SocialsBar() {
    const isMobile = useIsMobile();

    // Omit color utilities to preserve the native brand colors of the SVGs
    // Provide a comfortable 44x44px clickable target (p-2.5 around 24px icon) with hover/active transitions
    const brandIconClasses = `p-2.5 flex items-center justify-center rounded-lg transition-all duration-[${ANIMATION_DURATION_MS}ms] ${
        isMobile
            ? 'active:scale-95 active:opacity-75'
            : 'hover:scale-110 hover:opacity-80'
    }`;

    return (
        <div className="flex justify-center gap-2 items-center">
            {socialLinks.map((item) => (
                <ParallaxWrapper key={item.name} multiplier={4}>
                    <a
                        aria-label={item.name}
                        className={brandIconClasses}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <item.icon width={24} height={24} />
                    </a>
                </ParallaxWrapper>
            ))}
        </div>
    );
}