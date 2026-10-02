import { useLocation, useNavigate } from 'react-router'
import Logo from '../../assets/logo.svg?react'
import { useAppContext } from '../../context/appContext'
import useIsMobile from '../../lib/hooks/useIsMobile'
import NavMenu from './NavMenu'
import ParallaxWrapper from '../atoms/ParallaxWrapper'
import { useFirebaseAppContext } from '../../context/firebaseAppContext'
import { getAuth, onAuthStateChanged, User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { logoutAdmin } from '../../lib/adminLib'

const navItems: string[] = [
    "about",
    "resume",
    "projects"
]

export default function Navbar() {
    const appContext = useAppContext()
    const isMobile = useIsMobile();
    const navigate = useNavigate();
    const location = useLocation();
    const firebaseApp = useFirebaseAppContext();
    const [user, setUser] = useState<User | null>(null);

    const isAdminRoute = location.pathname.startsWith('/admin');

    useEffect(() => {
        const auth = getAuth(firebaseApp);
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribe();
    }, [firebaseApp]);

    // Nav handler
    const handleNavClick = (title: string) => {
        if (title === "home") {
            appContext.setNavSelect("home");
            navigate("/");
        } else {
            appContext.setNavSelect(title);
            navigate(title);
        }
    }

    const commonClasses = `fixed top-0 left-0 box-border w-full flex z-[10000] backdrop-blur-md bg-(--bg-color)/60`;
    
    // Inline animation style to replicate the spring
    const animationStyle = { animation: 'slideDown 0.5s ease-out forwards' };

    const desktopLayout = (
        <header
            className={`py-6 ${commonClasses}`}
            style={animationStyle}
            data-no-sprite-platform
        >
            <nav className='box-border px-10 w-full mx-auto max-w-(--max-width) flex items-center gap-8'>
                <ParallaxWrapper multiplier={3} className="-ml-3">
                    <button
                        aria-label="Home"
                        className="cursor-pointer appearance-none bg-transparent border-none p-3 flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity"
                        onClick={() => handleNavClick("home")}
                    >
                        <Logo className='h-5 w-auto fill-(--txt-body-color)' />
                    </button>
                </ParallaxWrapper>

                <div className='flex grow justify-start gap-8 h-full'>
                    {isAdminRoute ? (
                        user && (
                            <ParallaxWrapper multiplier={3} className="ml-auto">
                                <button
                                    aria-label="Logout"
                                    className="cursor-pointer appearance-none bg-transparent px-1 py-1 content-center title text-md hover:text-(--feedback-error) text-(--feedback-error) border-t-1 border-transparent transition-colors"
                                    onClick={async () => {
                                        await logoutAdmin(firebaseApp);
                                        navigate("/admin");
                                    }}
                                >
                                    Logout
                                </button>
                            </ParallaxWrapper>
                        )
                    ) : (
                        navItems.map((n, idx) => (
                            <ParallaxWrapper key={idx} multiplier={3}>
                                <button
                                    aria-label={n}
                                    className={`cursor-pointer appearance-none bg-transparent px-1 py-1 content-center title text-md hover:text-(--txt-highlight-color) border-t-1 transition-colors ${appContext.navSelect.startsWith(n) ? 'text-(--txt-subtitle-color) !border-(--txt-subtitle-color)' : 'text-(--txt-subtitle-color) !border-transparent'}`}
                                    onClick={() => handleNavClick(n)}
                                >
                                    {n}
                                </button>
                            </ParallaxWrapper>
                        ))
                    )}
                </div>
            </nav>
        </header>
    );

    const mobileLayout = (
        <header
            className={`px-6 py-3 items-center justify-between ${commonClasses}`}
            style={animationStyle}
            data-no-sprite-platform
        >
            <button
                aria-label="Home"
                className="cursor-pointer appearance-none bg-transparent border-none p-3 -m-3 flex items-center justify-center active:opacity-70 transition-opacity"
                onClick={() => handleNavClick("home")}
            >
                <Logo className='h-5 w-auto fill-(--txt-body-color)' />
            </button>
            <NavMenu />
        </header>
    );

    return (
        <>
            {isMobile ? mobileLayout : desktopLayout}
        </>
    )
}