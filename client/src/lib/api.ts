const API_BASE = ''

interface ApiOptions extends RequestInit {
    json?: unknown
}

class ApiClient {
    private token: string | null = null

    setToken(token: string | null) {
        this.token = token
        if (token) {
            localStorage.setItem('oasehub_token', token)
        } else {
            localStorage.removeItem('oasehub_token')
        }
    }

    getToken(): string | null {
        if (!this.token) {
            this.token = localStorage.getItem('oasehub_token')
        }
        return this.token
    }

    async request<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
        const { json, ...fetchOptions } = options

        const headers: HeadersInit = {
            ...(options.headers || {}),
        }

        if (json) {
            headers['Content-Type'] = 'application/json'
        }

        const token = this.getToken()
        if (token) {
            headers['Authorization'] = `Bearer ${token}`
        }

        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...fetchOptions,
            headers,
            body: json ? JSON.stringify(json) : options.body,
        })

        if (!response.ok) {
            const error = await response.json().catch(() => ({ message: 'Request failed' }))
            throw new Error(error.message || `HTTP ${response.status}`)
        }

        if (response.status === 204) {
            return undefined as T
        }

        return response.json()
    }

    get<T>(endpoint: string) {
        return this.request<T>(endpoint, { method: 'GET' })
    }

    post<T>(endpoint: string, data?: unknown) {
        return this.request<T>(endpoint, { method: 'POST', json: data })
    }

    put<T>(endpoint: string, data?: unknown) {
        return this.request<T>(endpoint, { method: 'PUT', json: data })
    }

    patch<T>(endpoint: string, data?: unknown) {
        return this.request<T>(endpoint, { method: 'PATCH', json: data })
    }

    delete<T>(endpoint: string) {
        return this.request<T>(endpoint, { method: 'DELETE' })
    }

    async upload<T>(endpoint: string, file: File, fieldName = 'file'): Promise<T> {
        const formData = new FormData()
        formData.append(fieldName, file)

        const headers: HeadersInit = {}
        const token = this.getToken()
        if (token) {
            headers['Authorization'] = `Bearer ${token}`
        }

        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers,
            body: formData,
        })

        if (!response.ok) {
            const error = await response.json().catch(() => ({ message: 'Upload failed' }))
            throw new Error(error.message)
        }

        return response.json()
    }
}

export const api = new ApiClient()
