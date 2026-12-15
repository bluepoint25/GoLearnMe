package cl.golearnme.service;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Catálogo aceptado por la plataforma. Se guardan identificadores estables
 * (no textos) para que el frontend los muestre en el idioma de cada persona.
 */
public final class Catalog {
    private Catalog() {}

    public static final List<String> AREAS = List.of(
            "it", "math", "languages", "music", "medicine", "law", "networks", "finance", "sales",
            "logistics", "theater", "physics", "chemistry", "biology", "history", "literature",
            "psychology", "accounting", "design", "engineering", "nutrition", "special-ed", "sports", "other");

    /** Idiomas (ISO 639-1) que una persona puede declarar que habla. */
    public static final List<String> LANGUAGES = List.of(
            "es", "en", "pt", "fr", "de", "it", "zh", "ja", "ko", "ar", "hi", "ru", "tr", "nl", "pl",
            "uk", "sw", "id", "vi", "fil", "qu", "gn", "arn", "ht");

    /** Cuánto sabe la persona que pide ayuda sobre el tema. */
    public static final List<String> LEVELS = List.of("none", "basic", "intermediate", "advanced");

    public static final List<String> MODALITIES = List.of("online", "inperson", "both");

    private static final Set<String> COUNTRIES = Set.of(Locale.getISOCountries());

    public static boolean validArea(String v) { return v != null && AREAS.contains(v); }
    public static boolean validLanguage(String v) { return v != null && LANGUAGES.contains(v); }
    public static boolean validLevel(String v) { return v != null && LEVELS.contains(v); }
    public static boolean validModality(String v) { return v != null && MODALITIES.contains(v); }
    public static boolean validCountry(String v) { return v != null && COUNTRIES.contains(v); }
}
