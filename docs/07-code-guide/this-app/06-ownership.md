# 6. 持ち主をたどって確かめる・同時の操作を順番にする

## たとえ

**家系図をたどる**。見開きには「持ち主」の欄が無い。見開きは話の子、話は漫画の子、漫画が持ち主を持つ。だから「この見開きは誰の物か」は、親をたどって確かめる。

## なぜ子に持ち主を持たせないか

持ち主を一番上（漫画）だけに持てば、「漫画は A さんの物なのに、その見開きは B さんの物」という**食い違いが起きようがない**（設計ルール B4・E2）。セリフもストーリーの子なので、同じく親のストーリーの持ち主で確かめる。

例外は**素材**。素材は1つの作品として、フォルダとは別に自分の持ち主を持つ（フォルダの間を動かす・入れ子のフォルダに備えるため。V5）。

## このアプリの例

`service/MangaSpreadService.java`

```java
MangaSpread spread = spreadRepository.findById(spreadId).orElseThrow(NotFoundException::new);
Owned owned = findOwnedEpisode(ownerId, spread.getEpisodeId());   // 見開き → 話 → 漫画

private Owned findOwnedEpisode(Long ownerId, Long episodeId) {
    MangaEpisode episode = episodeRepository.findByIdForUpdate(episodeId).orElseThrow(NotFoundException::new);
    Manga manga = mangaRepository.findByIdAndUserId(episode.getMangaId(), ownerId)
            .orElseThrow(NotFoundException::new);        // 漫画が本人の物でなければ「無い」
    return new Owned(manga, episode);
}
```

他人の物も、無い物も、同じ **404** にする。「403（見る権利が無い）」と返すと、「その番号の物が**ある**」ことを教えてしまうため（B3）。

保存のときは、配置に使った**素材もすべて本人の物か**確かめる（他人の素材の番号を送って、自分の漫画に置けないように。`MaterialService.requirePlaceable`）。

## 同時の操作を順番にする（行の鍵）

同じ漫画を2つのタブで開いて、同時に「見開きを足す」を押すと、どちらも「今は5個だから、6個目を足す」と考え、ページの順番が重なったり、上限を超えたりしかねない。

そこで、話の行を読むときに**鍵をかける**（`SELECT … FOR UPDATE`）。後から来た操作は、先の操作が終わるまで待つ。

`repository/MangaEpisodeRepository.java`

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("SELECT e FROM MangaEpisode e WHERE e.id = :id")
Optional<MangaEpisode> findByIdForUpdate(Long id);
```

たとえ：トイレの鍵。入っている間は、次の人は外で待つ。鍵はトランザクションが終わると外れる。

## 覚えておくこと

- 持ち主は一番上の親が持ち、子は親をたどって確かめる（素材は例外）
- 他人の物も無い物も 404
- 同じ話への見開きの操作は、行の鍵で1つずつ順に行う
