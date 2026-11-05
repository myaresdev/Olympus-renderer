import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../OlympusMessages';
import { GramCommentsEvent, GramFeedEvent, GramNewPostEvent, GramPhotosEvent, GramPostUpdateEvent, GramProfileEvent } from '../../incoming/gram';
import { IncomingHeader } from '../../incoming/IncomingHeader';
import { GetGramCommentsComposer, GetGramFeedComposer, GetGramPhotosComposer, GetGramProfileComposer, GramCommentComposer, GramDeleteCommentComposer, GramFollowComposer, GramLikeComposer, GramPublishPhotoComposer, GramPublishTextComposer } from '../../outgoing/gram';
import { OutgoingHeader } from '../../outgoing/OutgoingHeader';
import { GramCommentsParser } from './GramCommentsParser';
import { GramFeedParser } from './GramFeedParser';
import { GramNewPostParser } from './GramNewPostParser';
import { GramPhotosParser } from './GramPhotosParser';
import { GramPostUpdateParser } from './GramPostUpdateParser';
import { GramProfileParser } from './GramProfileParser';

class TestWrapper
{
    constructor(private reader: BinaryReader)
    {}
    readInt()
    {
        return this.reader.readInt();
    }
    readBoolean()
    {
        return this.reader.readByte() === 1;
    }
    readString()
    {
        const length = this.reader.readShort();

        return this.reader.readBytes(length).toString('utf8');
    }
    get bytesAvailable()
    {
        return this.reader.remaining() > 0;
    }
}

const wrap = (writer: BinaryWriter) => new TestWrapper(new BinaryReader(writer.getBuffer())) as any;

const writePost = (writer: BinaryWriter, postId: number, userId: number, username: string, likes: number, comments: number, liked: boolean, message = '') =>
{
    writer.writeInt(postId);
    writer.writeInt(userId);
    writer.writeString(username);
    writer.writeString(`hr-${ userId }`);
    writer.writeInt(42);
    writer.writeString('Lobby');
    writer.writeInt(1700000000 + postId);
    writer.writeString(message.length ? '' : `http://cdn/${ postId }.png`);
    writer.writeString(message);
    writer.writeInt(likes);
    writer.writeInt(comments);
    writer.writeByte(liked ? 1 : 0);
};

describe('gram packet contract', () =>
{
    it('uses headers 4850-4865 and registers every pair', () =>
    {
        const messages = new OlympusMessages();

        expect(OutgoingHeader.GET_GRAM_FEED).toBe(4850);
        expect(IncomingHeader.GRAM_FEED).toBe(4851);
        expect(OutgoingHeader.GRAM_LIKE).toBe(4852);
        expect(IncomingHeader.GRAM_POST_UPDATE).toBe(4853);
        expect(OutgoingHeader.GET_GRAM_COMMENTS).toBe(4854);
        expect(IncomingHeader.GRAM_COMMENTS).toBe(4855);
        expect(OutgoingHeader.GRAM_COMMENT).toBe(4856);
        expect(OutgoingHeader.GRAM_DELETE_COMMENT).toBe(4857);
        expect(OutgoingHeader.GET_GRAM_PHOTOS).toBe(4858);
        expect(IncomingHeader.GRAM_PHOTOS).toBe(4859);
        expect(OutgoingHeader.GRAM_PUBLISH_PHOTO).toBe(4860);
        expect(OutgoingHeader.GRAM_PUBLISH_TEXT).toBe(4861);
        expect(IncomingHeader.GRAM_NEW_POST).toBe(4862);
        expect(OutgoingHeader.GET_GRAM_PROFILE).toBe(4863);
        expect(IncomingHeader.GRAM_PROFILE).toBe(4864);
        expect(OutgoingHeader.GRAM_FOLLOW).toBe(4865);

        expect(messages.composers.get(4850)).toBe(GetGramFeedComposer);
        expect(messages.composers.get(4852)).toBe(GramLikeComposer);
        expect(messages.composers.get(4854)).toBe(GetGramCommentsComposer);
        expect(messages.composers.get(4856)).toBe(GramCommentComposer);
        expect(messages.composers.get(4857)).toBe(GramDeleteCommentComposer);
        expect(messages.composers.get(4858)).toBe(GetGramPhotosComposer);
        expect(messages.composers.get(4860)).toBe(GramPublishPhotoComposer);
        expect(messages.composers.get(4861)).toBe(GramPublishTextComposer);
        expect(messages.composers.get(4863)).toBe(GetGramProfileComposer);
        expect(messages.composers.get(4865)).toBe(GramFollowComposer);
        expect(messages.events.get(4851)).toBe(GramFeedEvent);
        expect(messages.events.get(4853)).toBe(GramPostUpdateEvent);
        expect(messages.events.get(4855)).toBe(GramCommentsEvent);
        expect(messages.events.get(4859)).toBe(GramPhotosEvent);
        expect(messages.events.get(4862)).toBe(GramNewPostEvent);
        expect(messages.events.get(4864)).toBe(GramProfileEvent);
    });

    it('composes the request bodies in wire order', () =>
    {
        expect(new GetGramFeedComposer(2).getMessageArray()).toEqual([ 2, 0 ]);
        expect(new GetGramFeedComposer(0, 7).getMessageArray()).toEqual([ 0, 7 ]);
        expect(new GramLikeComposer(15, true).getMessageArray()).toEqual([ 15, true ]);
        expect(new GetGramCommentsComposer(15).getMessageArray()).toEqual([ 15 ]);
        expect(new GramCommentComposer(15, 'bella foto').getMessageArray()).toEqual([ 15, 'bella foto' ]);
        expect(new GramDeleteCommentComposer(9).getMessageArray()).toEqual([ 9 ]);
        expect(new GetGramPhotosComposer().getMessageArray()).toEqual([]);
        expect(new GramPublishPhotoComposer(945).getMessageArray()).toEqual([ 945 ]);
        expect(new GramPublishTextComposer('ciao hotel').getMessageArray()).toEqual([ 'ciao hotel' ]);
        expect(new GetGramProfileComposer(7).getMessageArray()).toEqual([ 7 ]);
        expect(new GramFollowComposer(7, true).getMessageArray()).toEqual([ 7, true ]);
    });

    it('parses a feed page with its posts', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(1);
        writer.writeInt(0);
        writer.writeByte(1);
        writer.writeInt(2);
        writePost(writer, 20, 3, 'alpha', 4, 1, true);
        writePost(writer, 19, 5, 'beta', 0, 0, false, 'solo testo');

        const parser = new GramFeedParser();
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.data.page).toBe(1);
        expect(parser.data.userId).toBe(0);
        expect(parser.data.hasMore).toBe(true);
        expect(parser.data.posts).toEqual([
            { postId: 20, userId: 3, username: 'alpha', figure: 'hr-3', roomId: 42, roomName: 'Lobby', timestamp: 1700000020, url: 'http://cdn/20.png', message: '', likeCount: 4, commentCount: 1, likedByMe: true },
            { postId: 19, userId: 5, username: 'beta', figure: 'hr-5', roomId: 42, roomName: 'Lobby', timestamp: 1700000019, url: '', message: 'solo testo', likeCount: 0, commentCount: 0, likedByMe: false }
        ]);
        expect(parser.flush()).toBe(true);
        expect(parser.data).toBeNull();
    });

    it('parses the owned photos', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(1);
        writer.writeInt(945); writer.writeString('http://cdn/2_1.png'); writer.writeInt(1700000500);

        const parser = new GramPhotosParser();
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.data).toEqual({ photos: [ { itemId: 945, url: 'http://cdn/2_1.png', timestamp: 1700000500 } ] });
    });

    it('parses the comment list and the post update', () =>
    {
        const comments = new BinaryWriter();
        comments.writeInt(20);
        comments.writeInt(1);
        comments.writeInt(8); comments.writeInt(5); comments.writeString('beta'); comments.writeString('hr-5'); comments.writeString('wow'); comments.writeInt(1700000100); comments.writeByte(0);

        const commentsParser = new GramCommentsParser();
        expect(commentsParser.parse(wrap(comments))).toBe(true);
        expect(commentsParser.data).toEqual({ postId: 20, comments: [ { id: 8, userId: 5, username: 'beta', figure: 'hr-5', message: 'wow', timestamp: 1700000100, canDelete: false } ] });

        const update = new BinaryWriter();
        update.writeInt(20); update.writeInt(5); update.writeInt(2); update.writeByte(1);

        const updateParser = new GramPostUpdateParser();
        expect(updateParser.parse(wrap(update))).toBe(true);
        expect(updateParser.data).toEqual({ postId: 20, likeCount: 5, commentCount: 2, likedByMe: true });
    });

    it('parses the new-post push and the profile header', () =>
    {
        const fresh = new BinaryWriter();
        writePost(fresh, 21, 5, 'beta', 0, 0, false, 'ciao');
        fresh.writeByte(1);

        const newPostParser = new GramNewPostParser();
        expect(newPostParser.parse(wrap(fresh))).toBe(true);
        expect(newPostParser.data.inHome).toBe(true);
        expect(newPostParser.data.post).toMatchObject({ postId: 21, userId: 5, username: 'beta', url: '', message: 'ciao', likeCount: 0, likedByMe: false });

        const profile = new BinaryWriter();
        profile.writeInt(5); profile.writeString('beta'); profile.writeString('hr-5'); profile.writeString('ciao a tutti');
        profile.writeInt(3); profile.writeInt(12); profile.writeInt(7); profile.writeByte(0);

        const profileParser = new GramProfileParser();
        expect(profileParser.parse(wrap(profile))).toBe(true);
        expect(profileParser.data).toEqual({ userId: 5, username: 'beta', figure: 'hr-5', motto: 'ciao a tutti', postCount: 3, followerCount: 12, followingCount: 7, followedByMe: false });
    });
});
