const ENDPOINT = "https://es.wikipedia.org/api/rest_v1/feed/onthisday/events";
const FORMATO_DIA = new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
    timeZone: "UTC"
});

export class WikipediaAPI {
    #consultas = new Map();

    async obtenerEfemeride(fecha) {
        const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
        if (!partes) return null;

        const [, anio, mes, dia] = partes;
        const fechaUTC = new Date(`${fecha}T00:00:00Z`);
        if (Number.isNaN(fechaUTC.getTime()) || fechaUTC.toISOString().slice(0, 10) !== fecha) {
            return null;
        }

        const ruta = `${mes}/${dia}`;
        if (!this.#consultas.has(ruta)) {
            const consulta = this.#consultar(ruta).catch((error) => {
                this.#consultas.delete(ruta);
                throw error;
            });
            this.#consultas.set(ruta, consulta);
        }

        const eventos = await this.#consultas.get(ruta);
        const evento = eventos.find((dato) => dato.year !== Number(anio)) ?? eventos[0];
        if (!evento) return null;

        const diaMes = FORMATO_DIA.format(fechaUTC);
        const pagina = diaMes.replaceAll(" ", "_");
        return {
            anio: evento.year,
            diaMes,
            texto: evento.text.trim().replace(/^\p{Ll}/u, (letra) => letra.toLocaleUpperCase("es")),
            fuente: `https://es.wikipedia.org/wiki/${encodeURIComponent(pagina)}#Acontecimientos`
        };
    }

    async #consultar(ruta) {
        const respuesta = await fetch(`${ENDPOINT}/${ruta}`, {
            signal: AbortSignal.timeout(8000)
        });
        if (respuesta.status === 404) return [];
        if (!respuesta.ok) throw new Error(`Wikipedia respondió con HTTP ${respuesta.status}.`);

        const { events } = await respuesta.json();
        if (!Array.isArray(events)) throw new Error("Wikipedia devolvió un formato inesperado.");
        return events.filter((dato) =>
            Number.isInteger(dato?.year) && typeof dato.text === "string" && dato.text.trim()
        );
    }
}
