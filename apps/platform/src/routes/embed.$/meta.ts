import type { MetaFunction } from '@kasperrt/smolter/preact';
import { robotsDirectives } from '../../constants/embedRobots';
import type { loader } from './loader';

export const embedRoomMeta: MetaFunction<typeof loader> = ({ loaderData }) => {
  const roomName = loaderData?.room.name || loaderData?.roomId;
  const roomDescription =
    loaderData?.room.roomType === 'WATCH'
      ? 'Embedded Watch Room'
      : 'Embedded Music Room';
  const title = roomName
    ? `${roomName} | ${roomDescription} | Zoff`
    : `${roomDescription} | Zoff`;

  return [
    { title },
    { name: 'robots', content: robotsDirectives },
    { name: 'googlebot', content: robotsDirectives },
    { name: 'bingbot', content: robotsDirectives },
  ];
};
