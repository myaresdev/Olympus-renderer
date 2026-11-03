import { BinaryReader, BinaryWriter } from '@olympus/utils';
import { describe, expect, it } from 'vitest';
import { OlympusMessages } from '../../../OlympusMessages';
import { GramCommentsEvent, GramFeedEvent, GramPostUpdateEvent } from '../../incoming/gram';
import { IncomingHeader } from '../../incoming/IncomingHeader';
import { GetGramCommentsComposer, GetGramFeedComposer, GramCommentComposer, GramDeleteCommentComposer, GramLikeComposer } from '../../outgoing/gram';
import { OutgoingHeader } from '../../outgoing/OutgoingHeader';
import { GramCommentsParser } from './GramCommentsParser';
import { GramFeedParser } from './GramFeedParser';
import { GramPostUpdateParser } from './GramPostUpdateParser';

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

const writePost = (writer: BinaryWriter, photoId: number, userId: number, username: string, likes: number, comments: number, liked: boolean) =>
{
    writer.writeInt(photoId);
    writer.writeInt(userId);
    writer.writeString(username);
    writer.writeString(`hr-${ userId }`);
    writer.writeInt(42);
    writer.writeString('Lobby');
    writer.writeInt(1700000000 + photoId);
    writer.writeString(`http://cdn/${ photoId }.png`);
    writer.writeInt(likes);
    writer.writeInt(comments);
    writer.writeByte(liked ? 1 : 0);
};

describe('gram packet contract', () =>
{
    it('uses headers 4850-4857 and registers every pair', () =>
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

        expect(messages.composers.get(4850)).toBe(GetGramFeedComposer);
        expect(messages.composers.get(4852)).toBe(GramLikeComposer);
        expect(messages.composers.get(4854)).toBe(GetGramCommentsComposer);
        expect(messages.composers.get(4856)).toBe(GramCommentComposer);
        expect(messages.composers.get(4857)).toBe(GramDeleteCommentComposer);
        expect(messages.events.get(4851)).toBe(GramFeedEvent);
        expect(messages.events.get(4853)).toBe(GramPostUpdateEvent);
        expect(messages.events.get(4855)).toBe(GramCommentsEvent);
    });

    it('composes the request bodies in wire order', () =>
    {
        expect(new GetGramFeedComposer(2).getMessageArray()).toEqual([ 2, 0 ]);
        expect(new GetGramFeedComposer(0, 7).getMessageArray()).toEqual([ 0, 7 ]);
        expect(new GramLikeComposer(15, true).getMessageArray()).toEqual([ 15, true ]);
        expect(new GetGramCommentsComposer(15).getMessageArray()).toEqual([ 15 ]);
        expect(new GramCommentComposer(15, 'bella foto').getMessageArray()).toEqual([ 15, 'bella foto' ]);
        expect(new GramDeleteCommentComposer(9).getMessageArray()).toEqual([ 9 ]);
    });

    it('parses a feed page with its posts', () =>
    {
        const writer = new BinaryWriter();
        writer.writeInt(1);
        writer.writeInt(0);
        writer.writeByte(1);
        writer.writeInt(2);
        writePost(writer, 20, 3, 'alpha', 4, 1, true);
        writePost(writer, 19, 5, 'beta', 0, 0, false);

        const parser = new GramFeedParser();
        expect(parser.parse(wrap(writer))).toBe(true);
        expect(parser.data.page).toBe(1);
        expect(parser.data.userId).toBe(0);
        expect(parser.data.hasMore).toBe(true);
        expect(parser.data.posts).toEqual([
            { photoId: 20, userId: 3, username: 'alpha', figure: 'hr-3', roomId: 42, roomName: 'Lobby', timestamp: 1700000020, url: 'http://cdn/20.png', likeCount: 4, commentCount: 1, likedByMe: true },
            { photoId: 19, userId: 5, username: 'beta', figure: 'hr-5', roomId: 42, roomName: 'Lobby', timestamp: 1700000019, url: 'http://cdn/19.png', likeCount: 0, commentCount: 0, likedByMe: false }
        ]);
        expect(parser.flush()).toBe(true);
        expect(parser.data).toBeNull();
    });

    it('parses the comment list and the post update', () =>
    {
        const comments = new BinaryWriter();
        comments.writeInt(20);
        comments.writeInt(1);
        comments.writeInt(8); comments.writeInt(5); comments.writeString('beta'); comments.writeString('hr-5'); comments.writeString('wow'); comments.writeInt(1700000100); comments.writeByte(0);

        const commentsParser = new GramCommentsParser();
        expect(commentsParser.parse(wrap(comments))).toBe(true);
        expect(commentsParser.data).toEqual({ photoId: 20, comments: [ { id: 8, userId: 5, username: 'beta', figure: 'hr-5', message: 'wow', timestamp: 1700000100, canDelete: false } ] });

        const update = new BinaryWriter();
        update.writeInt(20); update.writeInt(5); update.writeInt(2); update.writeByte(1);

        const updateParser = new GramPostUpdateParser();
        expect(updateParser.parse(wrap(update))).toBe(true);
        expect(updateParser.data).toEqual({ photoId: 20, likeCount: 5, commentCount: 2, likedByMe: true });
    });
});
