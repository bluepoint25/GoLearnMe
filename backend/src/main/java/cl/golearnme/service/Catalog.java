package cl.golearnme.service;

import java.util.List;

/** Catálogo de áreas profesionales y regiones de Chile aceptadas por la plataforma. */
public final class Catalog {
    private Catalog() {}

    public static final List<String> AREAS = List.of(
            "Informática", "Matemáticas", "Idiomas", "Música", "Medicina", "Abogacía",
            "Redes y Telecomunicaciones", "Finanzas", "Comercial y Ventas", "Logística",
            "Teatro y Artes Escénicas", "Física", "Química", "Biología", "Historia",
            "Lenguaje y Literatura", "Psicología", "Contabilidad", "Diseño", "Ingeniería",
            "Nutrición", "Educación Diferencial", "Deportes", "Otra");

    public static final List<String> REGIONS = List.of(
            "Arica y Parinacota", "Tarapacá", "Antofagasta", "Atacama", "Coquimbo", "Valparaíso",
            "Metropolitana de Santiago", "O'Higgins", "Maule", "Ñuble", "Biobío", "La Araucanía",
            "Los Ríos", "Los Lagos", "Aysén", "Magallanes", "Online (todo Chile)");

    public static final List<String> MODALITIES = List.of("Online", "Presencial", "Ambas");

    public static boolean validArea(String area) { return area != null && AREAS.contains(area); }
    public static boolean validRegion(String region) { return region != null && REGIONS.contains(region); }
    public static boolean validModality(String m) { return m != null && MODALITIES.contains(m); }
}
