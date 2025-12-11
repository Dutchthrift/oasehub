import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

interface User {
    id: number
    username: string
    email: string
}

interface LoginCredentials {
    username: string
    password: string
}

interface RegisterData extends LoginCredentials {
    email: string
}

export function useAuth() {
    const queryClient = useQueryClient()

    const { data: user, isLoading, error } = useQuery<User | null>({
        queryKey: ['auth', 'me'],
        queryFn: async () => {
            const token = api.getToken()
            if (!token) return null
            try {
                return await api.get<User>('/api/auth/me')
            } catch {
                api.setToken(null)
                return null
            }
        },
        retry: false,
    })

    const loginMutation = useMutation({
        mutationFn: async (credentials: LoginCredentials) => {
            const response = await api.post<{ token: string; user: User }>('/api/auth/login', credentials)
            api.setToken(response.token)
            return response.user
        },
        onSuccess: (user) => {
            queryClient.setQueryData(['auth', 'me'], user)
        },
    })

    const registerMutation = useMutation({
        mutationFn: async (data: RegisterData) => {
            const response = await api.post<{ token: string; user: User }>('/api/auth/register', data)
            api.setToken(response.token)
            return response.user
        },
        onSuccess: (user) => {
            queryClient.setQueryData(['auth', 'me'], user)
        },
    })

    const logout = () => {
        api.setToken(null)
        queryClient.setQueryData(['auth', 'me'], null)
        queryClient.clear()
    }

    return {
        user,
        isLoading,
        error,
        login: loginMutation.mutateAsync,
        register: registerMutation.mutateAsync,
        logout,
        isLoggingIn: loginMutation.isPending,
        isRegistering: registerMutation.isPending,
    }
}
