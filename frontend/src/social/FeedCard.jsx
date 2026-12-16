import { useState } from "react";
import { LazyLoadImage } from "react-lazy-load-image-component";
import ReactPlaceholder from "react-placeholder";
import { Link } from "react-router";
import "swiper/css";
import "swiper/css/pagination";
// import "swiper/css/navigation";
// import "swiper/css/scrollbar";
import axios from "axios";
import PropTypes from "prop-types";
import { FaTrash } from "react-icons/fa";
import { Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useShallow } from "zustand/react/shallow";
import { getErrorStr } from "../shared";
import CallsignLoading from "../shared/CallsignLoading";
import useUserStore from "../stores/userStore";
import TimeAgo from "./TimeAgo";

/**
 * @typedef {object} BasePost
 * @property {string} fromUser - The ObjectId of the user who made the post.
 * @property {string[]} pictures - An array of file paths for the pictures uploaded by the user.
 * @property {string[]} videos - An array of file paths for the videos uploaded by the user.
 * @property {string} createdAt - The date and time the post was created.
 * @property {string} updatedAt - The date and time the post was last updated.
 */

/**
 * @typedef {object} Props
 * @property {BasePost} post - The post content
 * @property {string|undefined} pp - The post picture
 *
 * @param {Props} props
 */
const FeedCard = ({ posts, setPosts, post, pp, setAlert, id }) => {
  const { user, setUser } = useUserStore(
    useShallow((store) => ({
      user: store.user,
      setUser: store.setUser,
    })),
  );

  const pic =
    pp &&
    (typeof pp === "string"
      ? pp
      : pp.find((p) => p.callsign === post?.fromUser?.callsign)?.url);

  const [deleteDisabled, setDeleteDisabled] = useState(false);

  async function deletePost(e, p) {
    e.preventDefault(); // Prevent default link behavior
    e.stopPropagation(); // Stop event bubbling

    if (
      !window.confirm(
        `Vuoi davvero eliminare il post "${p.description}"${
          user?.isAdmin && p.fromUser._id !== user._id
            ? ` di ${p.fromUser.callsign}`
            : ""
        }?`,
      )
    ) {
      return;
    }

    setDeleteDisabled(true);

    try {
      await axios.delete(`/api/post/${p._id}`);
      setAlert({
        color: "success",
        msg: "Post eliminato con successo",
      });
      setUser({ ...user, posts: user.posts.filter((_p) => _p._id !== p._id) });
      setPosts(posts.filter((_p) => _p._id !== p._id));
    } catch (err) {
      console.log("error in post delete", err);
      setAlert({
        color: "failure",
        msg: getErrorStr(err?.response?.data?.err),
      });
    } finally {
      setDeleteDisabled(false);
    }
  }

  const lastComment =
    Array.isArray(post?.comments) &&
    post.comments.length > 0 &&
    post.comments[post.comments.length - 1];

  const hasMedia =
    !post || (post.pictures?.length || 0) + (post.videos?.length || 0) > 0;
  const mediaCount =
    (post?.pictures?.length || 0) + (post?.videos?.length || 0);

  return (
    <div
      id={id}
      className="w-full relative bg-white dark:bg-gray-800 border-y border-gray-200 dark:border-gray-700 md:border md:rounded-xl md:shadow-sm overflow-hidden"
    >
      <Link to={`/social/${post?._id}`} className="block">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3">
          {pic ? (
            <img
              src={pic}
              alt=""
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <div className="h-10 w-10 shrink-0 bg-gray-300 dark:bg-gray-600 rounded-full" />
          )}

          <div className="flex flex-col min-w-0">
            <ReactPlaceholder
              showLoadingAnimation
              type="text"
              rows={1}
              ready={!!post?.fromUser?.callsign}
            >
              <p className="font-semibold text-gray-900 dark:text-gray-100 leading-tight">
                <CallsignLoading user={post?.fromUser} />
              </p>
            </ReactPlaceholder>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {post?.createdAt ? (
                <TimeAgo createdAt={post.createdAt} />
              ) : (
                <span className="inline-block h-3 w-10 rounded bg-gray-200 dark:bg-gray-700 align-middle" />
              )}
            </p>
          </div>

          {user &&
            post &&
            (user.callsign === post.fromUser?.callsign || user.isAdmin) && (
              <button
                type="button"
                aria-label="Elimina post"
                title="Elimina post"
                onClick={(e) => deletePost(e, post)}
                disabled={deleteDisabled}
                className="ml-auto p-2 rounded-full text-gray-400 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:pointer-events-none"
              >
                <FaTrash className="h-4 w-4" />
              </button>
            )}
        </div>

        {/* Image & Video Slider */}
        {hasMedia &&
          (post ? (
            <div className="aspect-[4/5] sm:aspect-square bg-black">
              <Swiper
                spaceBetween={0}
                slidesPerView={1}
                pagination={mediaCount > 1 ? { clickable: true } : false}
                modules={mediaCount > 1 ? [Pagination] : []}
                loop={false}
                className="h-full w-full"
              >
                {post.pictures?.map((picture) => (
                  <SwiperSlide key={picture} className="h-full bg-black">
                    <LazyLoadImage
                      src={picture || "/images/no-image.png"}
                      className="h-full w-full object-cover"
                      wrapperClassName="!block h-full w-full"
                      alt="Feed card"
                    />
                  </SwiperSlide>
                ))}
                {post.videos?.map((video) => (
                  <SwiperSlide key={video} className="h-full bg-black">
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      src={`${video}#t=0.5`}
                      className="h-full w-full object-contain bg-black"
                    >
                      Your browser does not support the video tag.
                    </video>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          ) : (
            <div className="aspect-[4/5] sm:aspect-square bg-gray-200 dark:bg-gray-700 animate-pulse" />
          ))}

        {/* Description */}
        <div className="px-4 py-3">
          <ReactPlaceholder
            showLoadingAnimation
            type="text"
            rows={2}
            ready={!!post}
          >
            {post?.description && (
              <p className="text-base whitespace-pre-line line-clamp-4 text-gray-800 dark:text-gray-200">
                {post.description}
              </p>
            )}
          </ReactPlaceholder>
        </div>

        {/* Last comment */}
        {lastComment && (
          <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-2 text-sm text-gray-500 dark:text-gray-400">
            <p className="line-clamp-2">
              <span className="font-semibold text-gray-700 dark:text-gray-300">
                {lastComment.fromUser?.callsign}
              </span>{" "}
              {lastComment.content}
            </p>
          </div>
        )}
      </Link>
    </div>
  );
};

FeedCard.propTypes = {
  posts: PropTypes.array,
  setPosts: PropTypes.func,
  post: PropTypes.object,
  pp: PropTypes.oneOfType([PropTypes.string, PropTypes.array]),
  setAlert: PropTypes.func,
  id: PropTypes.string,
};

FeedCard.displayName = "FeedCard";

export default FeedCard;
