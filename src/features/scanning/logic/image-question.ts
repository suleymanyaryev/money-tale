import type { Message } from './api-style'

const answer = '7394'

/** A PNG of 320 by 160 pixels with the answer in black on white. */
const image =
  'iVBORw0KGgoAAAANSUhEUgAAAUAAAACgCAAAAABYyOpAAAADJElEQVR42u3c3WKDIAyG4dz/TbPDbd1sSb5EAr451ah9qoD8aIOQwiAAEEAAASQABBBAAAkAAQQQQAJAAAEEkAAQQAABJAAEEEAACQABBBBAAkAAAQSQABBAAH+c32xJ7q+jfMdGgPYSSnLedZQCWiBch1Ku41GAbu+p5JQHYQvAyC2bkZtekKwBDD70U8lPAAwXm3Ly1AHbAwoVj5g8d8DugAVVt0KwHWBR3R01sGMBTTm79Ht6A1ZW3gGEkwHtBkDbDvBih7Ta26dgWwBO1nmR6lt9ELcAnG+0umsftS61BYDim3lc99PmgIO1BLQ4oJNIfSOzloCK3/vt7irmCEBnx5sC6BW0loC+u0QBVHtVrCWgEygXcDwA8GWvYsBor+I6QGcZNNYBWkvA9NEJ7/P5eEC7C9BaAtYOj2UCvu7WAzB/dOwmwNETMNkvBGiTV9oCMN+vCvDvPicAuodSsgBHE8DUccXQa+AsoJ0GGBwQ8RcC14dpAFjvVwM4TgUMtVHCf8N6wOwScFQB/r/9NMBgSz1eES0HzJ0cFQQ0ALVGin9e2OgCKJ1fmVrkLEtnR5W3AtTmFvkaQ10BS27A6dlZY3qA8nrboYDS7CzXkEArwFDy7PygIwFTlroEG8IOwNjDvRfgcDfk5gFjtcsdgIl+M/1RAN4qOHmVjwJ823S02LvaSsBcP01wABgd+7hqUUfbj+7FEpsBXtbX+wGm+8WmZ3xIBlDMBfBYQAMwFXAAeA+gY+YKgN7dBUBvf/V6QHFtFYDq4rTIPo4e/0cCRnuk3qYeC2gKoGOh3YMAHZ3yFqfvAug/m3kRbD65ovbpD/jxgxTTv9PyAEdfQOct5jCyxwK+73OavEHF5UabA84X4gXF/26AA0D1tEorosjvWEAh+WBADaHEbzNACaHEbzfAoSBU+G0HOBSEAr/9AKXvIKfzbQlY9iHu8RRA6dNVuXy7Akrf38zk6/LNhIxrvyez4FcMAkAAAQSQABBAAAEkAAQQQAAJAAEEEEACQAABBJAAEEAAASQABBBAAAkAAQQQQAJAAAEEkAAQQAABJAAEcHF8Ab58r1J1Ez01AAAAAElFTkSuQmCC'

/**
 * Its answer is only in the image and cannot be guessed: some endpoints take the image out for a
 * model that does not read images, and give no error.
 */
export const imageQuestion: Message = {
  role: 'user',
  text: 'Which number is in this image? Reply with its digits only.',
  photos: [{ mediaType: 'image/png', base64: image }],
}

/** A model may write the number with a separator. */
export const holdsAnswer = (reply: string) => reply.replaceAll(/[\s.,]/g, '').includes(answer)
