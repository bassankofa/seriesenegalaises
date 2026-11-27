package sn.sunuserie.app.data

data class SeriesItem(
    val id: String,
    val title: String,
    val genre: String,
    val language: String,
    val releaseYear: Int,
    val creator: String,
    val city: String,
    val synopsis: String,
    val posterUrl: String
)

data class EpisodeItem(
    val id: String,
    val seriesId: String,
    val season: Int,
    val episodeNumber: Int,
    val title: String,
    val synopsis: String,
    val durationSeconds: Int,
    val videoUrl: String
)

data class CommentItem(
    val id: String,
    val episodeId: String,
    val authorName: String,
    val authorCity: String,
    val content: String,
    val likes: Int,
    val createdAt: String
)

enum class SeriesSortMode {
    TITLE_AZ,
    RECENT,
    MOST_POPULAR
}
