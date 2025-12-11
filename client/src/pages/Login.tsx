import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

export function Login() {
    const { login, register, isLoggingIn, isRegistering } = useAuth()
    const [isRegisterMode, setIsRegisterMode] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        email: '',
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setError(null)

        try {
            if (isRegisterMode) {
                await register(formData)
            } else {
                await login({ username: formData.username, password: formData.password })
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Er is iets misgegaan')
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-oase-surface p-4">
            <div className="w-full max-w-md">
                {/* Logo */}
                <div className="text-center mb-10">
                    <h1 className="text-5xl font-bold tracking-tight text-oase-primary mb-3">
                        OaseHub
                    </h1>
                    <p className="text-oase-secondary font-medium">
                        Event & Style Operations
                    </p>
                </div>

                {/* Form Card */}
                <div className="bg-white rounded-2xl shadow-xl shadow-stone-200/50 p-8 border border-border">
                    <h2 className="text-2xl font-semibold text-oase-primary mb-6">
                        {isRegisterMode ? 'Account aanmaken' : 'Welkom terug'}
                    </h2>

                    {error && (
                        <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label className="block text-sm font-medium text-oase-secondary mb-2">
                                Gebruikersnaam
                            </label>
                            <input
                                type="text"
                                value={formData.username}
                                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                className={cn(
                                    'w-full px-4 py-3 rounded-xl border border-input bg-oase-surface',
                                    'focus:outline-none focus:ring-2 focus:ring-oase-clay/20 focus:border-oase-clay',
                                    'transition-all duration-200'
                                )}
                                required
                            />
                        </div>

                        {isRegisterMode && (
                            <div>
                                <label className="block text-sm font-medium text-oase-secondary mb-2">
                                    E-mail
                                </label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className={cn(
                                        'w-full px-4 py-3 rounded-xl border border-input bg-oase-surface',
                                        'focus:outline-none focus:ring-2 focus:ring-oase-clay/20 focus:border-oase-clay',
                                        'transition-all duration-200'
                                    )}
                                    required
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-oase-secondary mb-2">
                                Wachtwoord
                            </label>
                            <input
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                className={cn(
                                    'w-full px-4 py-3 rounded-xl border border-input bg-oase-surface',
                                    'focus:outline-none focus:ring-2 focus:ring-oase-clay/20 focus:border-oase-clay',
                                    'transition-all duration-200'
                                )}
                                required
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isLoggingIn || isRegistering}
                            className={cn(
                                'w-full py-4 rounded-xl font-semibold mt-4',
                                'bg-oase-primary text-white shadow-lg shadow-oase-primary/20',
                                'hover:bg-black hover:transform hover:-translate-y-0.5',
                                'transition-all duration-200',
                                'disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none'
                            )}
                        >
                            {isLoggingIn || isRegistering
                                ? 'Even geduld...'
                                : isRegisterMode
                                    ? 'Account aanmaken'
                                    : 'Inloggen'}
                        </button>
                    </form>

                    <div className="mt-8 text-center pt-6 border-t border-border">
                        <button
                            onClick={() => setIsRegisterMode(!isRegisterMode)}
                            className="text-sm text-oase-secondary hover:text-oase-primary font-medium transition-colors"
                        >
                            {isRegisterMode
                                ? 'Heb je al een account? Log in'
                                : 'Nog geen account? Registreer'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}
