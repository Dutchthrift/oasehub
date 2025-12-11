export function Inbox() {
    return (
        <div className="p-6 lg:p-8">
            <div className="mb-8">
                <h1 className="text-3xl font-semibold text-oase-charcoal">Berichten</h1>
                <p className="text-oase-warm-gray mt-1">Unified communicatie inbox</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-12rem)]">
                {/* Client list */}
                <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
                    <div className="p-4 border-b border-border">
                        <input
                            type="text"
                            placeholder="Zoek klant..."
                            className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
                        />
                    </div>
                    <div className="p-4">
                        <p className="text-oase-warm-gray text-sm text-center">
                            Geen klanten met berichten.
                        </p>
                    </div>
                </div>

                {/* Conversation */}
                <div className="lg:col-span-2 bg-card rounded-xl shadow-sm border border-border flex flex-col">
                    <div className="flex-1 flex items-center justify-center p-4">
                        <p className="text-oase-warm-gray">
                            Selecteer een klant om berichten te bekijken.
                        </p>
                    </div>

                    {/* Quick links */}
                    <div className="p-4 border-t border-border flex gap-2">
                        <a
                            href="https://web.whatsapp.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 transition-colors"
                        >
                            Open WhatsApp Web ↗
                        </a>
                        <a
                            href="https://business.facebook.com/latest/inbox"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
                        >
                            Open Meta Suite ↗
                        </a>
                    </div>
                </div>
            </div>
        </div>
    )
}
