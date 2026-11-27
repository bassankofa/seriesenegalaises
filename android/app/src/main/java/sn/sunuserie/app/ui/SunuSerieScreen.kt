package sn.sunuserie.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import sn.sunuserie.app.data.CommentItem
import sn.sunuserie.app.data.EpisodeItem
import sn.sunuserie.app.data.SeriesItem

@Composable
fun SunuSerieScreen(
    seriesList: List<SeriesItem>,
    episodes: List<EpisodeItem>,
    commentsByEpisode: Map<String, List<CommentItem>>,
    onVoiceSearchClick: () -> Unit,
    onPostComment: (episodeId: String, author: String, content: String) -> Unit
) {
    var searchQuery by remember { mutableStateOf("") }
    var selectedSeriesId by remember { mutableStateOf(seriesList.firstOrNull()?.id.orEmpty()) }
    var selectedEpisodeId by remember { mutableStateOf(episodes.firstOrNull()?.id.orEmpty()) }
    var commentText by remember { mutableStateOf("") }

    val filteredSeries = remember(seriesList, searchQuery) {
        if (searchQuery.isBlank()) seriesList
        else seriesList.filter { it.title.contains(searchQuery, ignoreCase = true) }
    }

    val seriesEpisodes = remember(episodes, selectedSeriesId) {
        episodes.filter { it.seriesId == selectedSeriesId }
            .sortedWith(compareBy({ it.season }, { it.episodeNumber }))
    }

    val activeComments = commentsByEpisode[selectedEpisodeId].orEmpty()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text("SunuSérie", style = MaterialTheme.typography.headlineMedium)

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = searchQuery,
                onValueChange = { searchQuery = it },
                modifier = Modifier.weight(1f),
                placeholder = { Text("Rechercher ou prononcer une série...") },
                singleLine = true
            )
            Button(onClick = onVoiceSearchClick) {
                Text("Voix")
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            items(filteredSeries, key = { it.id }) { series ->
                Card(
                    onClick = {
                        selectedSeriesId = series.id
                        selectedEpisodeId = episodes.firstOrNull { it.seriesId == series.id }?.id.orEmpty()
                    }
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text(series.title, style = MaterialTheme.typography.titleMedium)
                        Text(
                            "${series.genre} · ${series.language} · ${series.releaseYear}",
                            style = MaterialTheme.typography.bodySmall
                        )
                    }
                }
            }

            if (seriesEpisodes.isNotEmpty()) {
                item {
                    Text("Épisodes", style = MaterialTheme.typography.titleMedium)
                }
                items(seriesEpisodes, key = { it.id }) { episode ->
                    OutlinedCard(onClick = { selectedEpisodeId = episode.id }) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text("S${episode.season} E${episode.episodeNumber} · ${episode.title}")
                            Text(episode.synopsis, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }

            if (selectedEpisodeId.isNotBlank()) {
                item {
                    Text("Commentaires des fans (${activeComments.size})", style = MaterialTheme.typography.titleMedium)
                }
                items(activeComments, key = { it.id }) { comment ->
                    Column(modifier = Modifier.padding(vertical = 4.dp)) {
                        Text("${comment.authorName} · ${comment.authorCity}", style = MaterialTheme.typography.labelMedium)
                        Text(comment.content, style = MaterialTheme.typography.bodyMedium)
                    }
                }
                item {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = commentText,
                            onValueChange = { commentText = it },
                            modifier = Modifier.weight(1f),
                            placeholder = { Text("Ajouter un commentaire...") }
                        )
                        Button(
                            onClick = {
                                if (commentText.isNotBlank()) {
                                    onPostComment(selectedEpisodeId, "Fan Android", commentText.trim())
                                    commentText = ""
                                }
                            }
                        ) {
                            Text("Envoyer")
                        }
                    }
                }
            }
        }
    }
}
