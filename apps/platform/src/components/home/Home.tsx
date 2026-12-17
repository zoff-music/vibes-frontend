import {
  useLoaderData,
  useNavigate,
  useNavigation,
  useRouter,
  useSearchParams,
  useURLLocation,
} from '@kasperrt/smolter/preact';
import { matchRoutes } from '@kasperrt/smolter/utils';
import { useEffect } from 'preact/hooks';
import { useExperience } from '../../hooks/useExperience';
import { HomeScreen } from '../../routes/_index/components/HomeScreen';
import type { loader } from '../../routes/_index/loader';
import { homeSettingsTab, retainHomeData } from '../../utils/homePanel';

export function Home() {
  const loaderData = useLoaderData<typeof loader>();
  const { data } = loaderData;
  const experience = useExperience();
  const settings = Boolean(homeSettingsTab(useURLLocation().pathname));
  useEffect(
    () => retainHomeData(experience, loaderData, settings),
    [experience, loaderData, settings],
  );
  const navigate = useNavigate();
  const router = useRouter();
  const navigation = useNavigation();
  const destination =
    navigation.state === 'loading' && navigation.location
      ? matchRoutes(router.routes, navigation.location.pathname)
      : null;
  const [searchParams] = useSearchParams();

  return (
    <HomeScreen
      key={searchParams.get('mode') ?? 'room'}
      data={data}
      navigate={navigate}
      {...(destination?.route.path === '/:id/*' &&
        destination.params.id && {
          pendingRoomSlug: destination.params.id,
        })}
      searchParams={searchParams}
    />
  );
}
