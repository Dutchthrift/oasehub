export function Inventory() {
    return (
        <div className="p-6 lg:p-8">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-semibold text-oase-charcoal">Inventaris</h1>
                    <p className="text-oase-warm-gray mt-1">Beheer je verhuur items</p>
                </div>
                <button className="px-4 py-2 bg-oase-charcoal text-white rounded-lg hover:bg-oase-warm-gray transition-colors">
                    + Nieuw item
                </button>
            </div>

            <div className="bg-card rounded-xl p-6 shadow-sm border border-border">
                <p className="text-oase-warm-gray text-center py-12">
                    Nog geen items in je inventaris. Voeg je eerste item toe!
                </p>
            </div>
        </div>
    )
}
