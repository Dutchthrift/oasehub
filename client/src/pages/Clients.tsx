export function Clients() {
    return (
        <div className="p-6 lg:p-8">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-semibold text-oase-charcoal">Klanten</h1>
                    <p className="text-oase-warm-gray mt-1">Klanten CRM overzicht</p>
                </div>
                <button className="px-4 py-2 bg-oase-charcoal text-white rounded-lg hover:bg-oase-warm-gray transition-colors">
                    + Nieuwe klant
                </button>
            </div>

            <div className="bg-card rounded-xl p-6 shadow-sm border border-border">
                <p className="text-oase-warm-gray text-center py-12">
                    Nog geen klanten. Voeg je eerste klant toe!
                </p>
            </div>
        </div>
    )
}
