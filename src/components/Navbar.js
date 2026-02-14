'use client';

import { useAuth } from '@/lib/auth-context';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Navbar() {
    const { user, userProfile, logout } = useAuth();
    const router = useRouter();

    const handleLogout = async () => {
        await logout();
        router.push('/');
    };

    const getInitial = () => {
        if (userProfile?.displayName) return userProfile.displayName[0].toUpperCase();
        if (user?.email) return user.email[0].toUpperCase();
        return '?';
    };

    return (
        <nav className="navbar">
            <div className="navbar-inner">
                <Link href="/" className="logo">
                    <div className="logo-icon">⚡</div>
                    BrandSnap
                </Link>

                <div className="nav-links">
                    {user ? (
                        <>
                            <Link href="/dashboard">Dashboard</Link>
                            <Link href="/credits">Buy Credits</Link>
                            <div className="nav-user">
                                <div className="nav-credits">
                                    <span className="credit-icon">💎</span>
                                    <span>{userProfile?.credits ?? 0}</span>
                                </div>
                                <div className="nav-avatar" onClick={handleLogout} title="Sign out">
                                    {getInitial()}
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <Link href="/login">Login</Link>
                            <Link href="/signup" className="btn btn-primary btn-sm">
                                Get Started Free
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
